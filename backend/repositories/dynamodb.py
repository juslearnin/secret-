"""DynamoDB adapter matching the project plan's four-table design.

Users is an existing table and is preserved. GroupMembers requires a GSI named
UserGroupsIndex with partition key userIndexPk and sort key userIndexSk.
Assignments uses assignmentKey as its sort key so old draw versions can be retained.
"""
from decimal import Decimal
import os
import boto3
from boto3.dynamodb.conditions import Key
from boto3.dynamodb.types import TypeDeserializer, TypeSerializer
from botocore.exceptions import ClientError
from backend.errors import Conflict, Forbidden, NotFound

_serializer = TypeSerializer()
_deserializer = TypeDeserializer()


def _normalize(value):
    if isinstance(value, Decimal):
        return int(value) if value % 1 == 0 else float(value)
    if isinstance(value, list):
        return [_normalize(v) for v in value]
    if isinstance(value, dict):
        return {k: _normalize(v) for k, v in value.items()}
    return value


def _serialize_item(item):
    return {k: _serializer.serialize(v) for k, v in item.items()}


def _is_condition_failed(exc: ClientError) -> bool:
    code = exc.response.get('Error', {}).get('Code', '')
    return code in ('ConditionalCheckFailedException', 'TransactionCanceledException')


def _cancel_reasons(exc: ClientError):
    return [r.get('Code') for r in exc.response.get('CancellationReasons', [])]


class DynamoRepository:
    def __init__(self):
        region = os.getenv('AWS_REGION', 'ap-southeast-2')
        dynamodb = boto3.resource('dynamodb', region_name=region)
        self.client = boto3.client('dynamodb', region_name=region)
        self.users_name = os.environ['USERS_TABLE']
        self.groups_name = os.environ['GROUPS_TABLE']
        self.members_name = os.environ['GROUP_MEMBERS_TABLE']
        self.assignments_name = os.environ['ASSIGNMENTS_TABLE']
        self.users = dynamodb.Table(self.users_name)
        self.groups = dynamodb.Table(self.groups_name)
        self.members = dynamodb.Table(self.members_name)
        self.assignments = dynamodb.Table(self.assignments_name)

    def get_user(self, uid):
        item = self.users.get_item(Key={'userId': uid}, ConsistentRead=True).get('Item')
        return _normalize(item) if item else None

    def put_user(self, item):
        self.users.put_item(Item=item)

    def get_group(self, gid):
        item = self.groups.get_item(Key={'groupId': gid}, ConsistentRead=True).get('Item')
        return _normalize(item) if item else None

    def put_group(self, item):
        self.groups.put_item(Item=item)

    def create_group_atomic(self, group, member):
        try:
            self.client.transact_write_items(
                TransactItems=[
                    {
                        'Put': {
                            'TableName': self.groups_name,
                            'Item': _serialize_item(group),
                            'ConditionExpression': 'attribute_not_exists(groupId)',
                        }
                    },
                    {
                        'Put': {
                            'TableName': self.members_name,
                            'Item': _serialize_item(member),
                            'ConditionExpression': 'attribute_not_exists(groupId)',
                        }
                    },
                ]
            )
        except ClientError as exc:
            if _is_condition_failed(exc):
                raise Conflict('GROUP_EXISTS', 'Group already exists; please try again') from exc
            raise

    def get_member(self, gid, uid):
        item = self.members.get_item(Key={'groupId': gid, 'userId': uid}, ConsistentRead=True).get('Item')
        return _normalize(item) if item else None

    def put_member(self, item):
        self.members.put_item(Item=item)

    def join_group_atomic(self, gid, uid, member, invite_code):
        try:
            self.client.transact_write_items(
                TransactItems=[
                    {
                        'ConditionCheck': {
                            'TableName': self.groups_name,
                            'Key': _serialize_item({'groupId': gid}),
                            'ConditionExpression': 'attribute_exists(groupId) AND #s = :open AND inviteCode = :code',
                            'ExpressionAttributeNames': {'#s': 'status'},
                            'ExpressionAttributeValues': {
                                ':open': _serializer.serialize('OPEN'),
                                ':code': _serializer.serialize(invite_code),
                            },
                        }
                    },
                    {
                        'Put': {
                            'TableName': self.members_name,
                            'Item': _serialize_item(member),
                            'ConditionExpression': 'attribute_not_exists(#s) OR #s <> :active',
                            'ExpressionAttributeNames': {'#s': 'status'},
                            'ExpressionAttributeValues': {':active': _serializer.serialize('ACTIVE')},
                        }
                    },
                ]
            )
        except ClientError as exc:
            if not _is_condition_failed(exc):
                raise
            g = self.get_group(gid)
            if not g:
                raise NotFound('Group not found') from exc
            if not invite_code or g.get('inviteCode') != invite_code:
                raise Forbidden('Invalid invitation code') from exc
            if g.get('status') != 'OPEN':
                raise Conflict('GROUP_NOT_OPEN', 'This group is no longer accepting participants') from exc
            old = self.get_member(gid, uid)
            if old and old.get('status') == 'ACTIVE':
                raise Conflict('ALREADY_MEMBER', 'You have already joined this group') from exc
            raise Conflict('JOIN_CONFLICT', 'Could not join group due to a concurrent update') from exc

    def mark_member_left(self, gid, uid, left_at, reason=None):
        expr = 'SET #s = :left, leftAt = :leftAt'
        values = {':left': 'LEFT', ':leftAt': left_at, ':active': 'ACTIVE'}
        if reason is not None:
            expr += ', dropoutReason = :reason'
            values[':reason'] = reason
        try:
            response = self.members.update_item(
                Key={'groupId': gid, 'userId': uid},
                UpdateExpression=expr,
                ConditionExpression='attribute_exists(groupId) AND #s = :active',
                ExpressionAttributeNames={'#s': 'status'},
                ExpressionAttributeValues=values,
                ReturnValues='ALL_NEW',
            )
            return _normalize(response.get('Attributes', {}))
        except ClientError as exc:
            if _is_condition_failed(exc):
                raise NotFound('Active participant not found') from exc
            raise

    def update_group_if_unlocked(self, gid, expected_version, updates):
        set_parts = []
        names = {}
        values = {
            ':v': int(expected_version),
            ':sealed': 'SEALED',
            ':revealing': 'REVEALING',
            ':frozen': 'FROZEN',
        }
        for idx, (key, val) in enumerate(updates.items()):
            nk = f'#k{idx}'
            vk = f':val{idx}'
            names[nk] = key
            values[vk] = val
            set_parts.append(f'{nk} = {vk}')
        try:
            response = self.groups.update_item(
                Key={'groupId': gid},
                UpdateExpression='SET ' + ', '.join(set_parts),
                ConditionExpression=(
                    'attribute_exists(groupId) AND drawVersion = :v AND '
                    '(attribute_not_exists(drawState) OR '
                    '(drawState <> :sealed AND drawState <> :revealing AND drawState <> :frozen))'
                ),
                ExpressionAttributeNames=names,
                ExpressionAttributeValues=values,
                ReturnValues='ALL_NEW',
            )
            return _normalize(response.get('Attributes', {}))
        except ClientError as exc:
            if _is_condition_failed(exc):
                raise Conflict('DRAW_ALREADY_STARTED', 'Settings cannot change after the draw') from exc
            raise

    def update_member_if_unlocked(self, gid, uid, expected_version, updates, conflict_code='STATE_LOCKED', conflict_message='Changes are locked after the draw'):
        set_parts = []
        member_names = {'#s': 'status'}
        member_values = {':active': _serializer.serialize('ACTIVE')}
        for idx, (key, val) in enumerate(updates.items()):
            nk = f'#k{idx}'
            vk = f':val{idx}'
            member_names[nk] = key
            member_values[vk] = _serializer.serialize(val)
            set_parts.append(f'{nk} = {vk}')
        try:
            self.client.transact_write_items(
                TransactItems=[
                    {
                        'ConditionCheck': {
                            'TableName': self.groups_name,
                            'Key': _serialize_item({'groupId': gid}),
                            'ConditionExpression': (
                                'attribute_exists(groupId) AND drawVersion = :v AND '
                                '(attribute_not_exists(drawState) OR '
                                '(drawState <> :sealed AND drawState <> :revealing AND drawState <> :frozen))'
                            ),
                            'ExpressionAttributeValues': {
                                ':v': _serializer.serialize(int(expected_version)),
                                ':sealed': _serializer.serialize('SEALED'),
                                ':revealing': _serializer.serialize('REVEALING'),
                                ':frozen': _serializer.serialize('FROZEN'),
                            },
                        }
                    },
                    {
                        'Update': {
                            'TableName': self.members_name,
                            'Key': _serialize_item({'groupId': gid, 'userId': uid}),
                            'UpdateExpression': 'SET ' + ', '.join(set_parts),
                            'ConditionExpression': 'attribute_exists(groupId) AND #s = :active',
                            'ExpressionAttributeNames': member_names,
                            'ExpressionAttributeValues': member_values,
                        }
                    },
                ]
            )
            return self.get_member(gid, uid)
        except ClientError as exc:
            if _is_condition_failed(exc):
                raise Conflict(conflict_code, conflict_message) from exc
            raise

    def list_members(self, gid):
        items = []
        args = {'KeyConditionExpression': Key('groupId').eq(gid), 'ConsistentRead': True}
        while True:
            response = self.members.query(**args)
            items.extend(response.get('Items', []))
            key = response.get('LastEvaluatedKey')
            if not key:
                return [_normalize(i) for i in items]
            args['ExclusiveStartKey'] = key

    def list_groups_for_user(self, uid):
        items = []
        args = {
            'IndexName': 'UserGroupsIndex',
            'KeyConditionExpression': Key('userIndexPk').eq('USER#' + uid),
        }
        while True:
            response = self.members.query(**args)
            items.extend(response.get('Items', []))
            key = response.get('LastEvaluatedKey')
            if not key:
                break
            args['ExclusiveStartKey'] = key
        groups = []
        for member in items:
            if member.get('status') != 'ACTIVE':
                continue
            group = self.get_group(member['groupId'])
            if group:
                groups.append(group)
        return groups

    def scan_groups(self):
        items = []
        args = {}
        while True:
            response = self.groups.scan(**args)
            items.extend(response.get('Items', []))
            key = response.get('LastEvaluatedKey')
            if not key:
                return [_normalize(i) for i in items]
            args['ExclusiveStartKey'] = key

    def put_assignments(self, gid, version, mapping):
        with self.assignments.batch_writer() as batch:
            for giver, receiver in mapping.items():
                batch.put_item(
                    Item={
                        'groupId': gid,
                        'assignmentKey': f'VERSION#{version:06d}#GIVER#{giver}',
                        'giverId': giver,
                        'receiverId': receiver,
                        'drawVersion': int(version),
                    }
                )

    def publish_draw_atomic(self, gid, expected_version, expected_states, new_version, mapping, group_updates):
        state_placeholders = {f':st{i}': _serializer.serialize(s) for i, s in enumerate(expected_states)}
        state_expr = ', '.join(state_placeholders.keys())
        set_parts = []
        names = {}
        values = {':v': _serializer.serialize(int(expected_version)), **state_placeholders}
        for idx, (key, val) in enumerate(group_updates.items()):
            nk = f'#g{idx}'
            vk = f':gv{idx}'
            names[nk] = key
            values[vk] = _serializer.serialize(val)
            set_parts.append(f'{nk} = {vk}')
        cond_expr = f'attribute_exists(groupId) AND drawVersion = :v AND drawState IN ({state_expr})'

        try:
            if len(mapping) <= 99:
                transact_items = [
                    {
                        'Update': {
                            'TableName': self.groups_name,
                            'Key': _serialize_item({'groupId': gid}),
                            'UpdateExpression': 'SET ' + ', '.join(set_parts),
                            'ConditionExpression': cond_expr,
                            'ExpressionAttributeNames': names,
                            'ExpressionAttributeValues': values,
                        }
                    }
                ]
                for giver, receiver in mapping.items():
                    transact_items.append(
                        {
                            'Put': {
                                'TableName': self.assignments_name,
                                'Item': _serialize_item(
                                    {
                                        'groupId': gid,
                                        'assignmentKey': f'VERSION#{new_version:06d}#GIVER#{giver}',
                                        'giverId': giver,
                                        'receiverId': receiver,
                                        'drawVersion': int(new_version),
                                    }
                                ),
                                'ConditionExpression': 'attribute_not_exists(assignmentKey)',
                            }
                        }
                    )
                self.client.transact_write_items(TransactItems=transact_items)
            else:
                # DynamoDB transactions support at most 100 actions; stage the new
                # version first, then flip drawVersion/drawState conditionally.
                self.put_assignments(gid, new_version, mapping)
                self.client.update_item(
                    TableName=self.groups_name,
                    Key=_serialize_item({'groupId': gid}),
                    UpdateExpression='SET ' + ', '.join(set_parts),
                    ConditionExpression=cond_expr,
                    ExpressionAttributeNames=names,
                    ExpressionAttributeValues=values,
                )
            return self.get_group(gid)
        except ClientError as exc:
            if _is_condition_failed(exc):
                raise Conflict(
                    'DRAW_STATE_CHANGED',
                    'The draw state changed concurrently; please refresh and try again',
                ) from exc
            raise

    def record_reveal_atomic(self, gid, uid, expected_version, revealed_at):
        current_group = self.get_group(gid)
        if not current_group:
            raise NotFound('Group not found')
        state = current_group.get('drawState', 'NOT_STARTED')
        if state == 'NOT_STARTED':
            raise Conflict('DRAW_NOT_STARTED', 'The Secret Santa draw has not been generated yet')
        if state == 'INVALIDATED':
            raise Conflict('DRAW_INVALIDATED', 'This draw version has been invalidated')
        if state == 'FROZEN':
            raise Conflict('DRAW_FROZEN', 'This round is frozen and cannot reveal new assignments')
        if int(current_group.get('drawVersion', 0)) != int(expected_version):
            raise Conflict('DRAW_STATE_CHANGED', 'The draw version changed concurrently; please refresh and try again')

        current_member = self.get_member(gid, uid)
        if not current_member or current_member.get('status') != 'ACTIVE':
            raise Forbidden('You are not an active member of this group')
        if current_member.get('hasRevealed'):
            return current_group, current_member

        try:
            self.client.transact_write_items(
                TransactItems=[
                    {
                        'Update': {
                            'TableName': self.members_name,
                            'Key': _serialize_item({'groupId': gid, 'userId': uid}),
                            'UpdateExpression': 'SET hasRevealed = :true, revealedAt = :now',
                            'ConditionExpression': (
                                'attribute_exists(groupId) AND #s = :active AND '
                                '(attribute_not_exists(hasRevealed) OR hasRevealed = :false)'
                            ),
                            'ExpressionAttributeNames': {'#s': 'status'},
                            'ExpressionAttributeValues': {
                                ':true': _serializer.serialize(True),
                                ':false': _serializer.serialize(False),
                                ':active': _serializer.serialize('ACTIVE'),
                                ':now': _serializer.serialize(revealed_at),
                            },
                        }
                    },
                    {
                        'Update': {
                            'TableName': self.groups_name,
                            'Key': _serialize_item({'groupId': gid}),
                            'UpdateExpression': 'SET drawState = :revealing, updatedAt = :now ADD revealedCount :one',
                            'ConditionExpression': (
                                'attribute_exists(groupId) AND drawVersion = :v AND '
                                '(drawState = :sealed OR drawState = :revealing)'
                            ),
                            'ExpressionAttributeValues': {
                                ':v': _serializer.serialize(int(expected_version)),
                                ':sealed': _serializer.serialize('SEALED'),
                                ':revealing': _serializer.serialize('REVEALING'),
                                ':now': _serializer.serialize(revealed_at),
                                ':one': _serializer.serialize(1),
                            },
                        }
                    },
                ]
            )
            return self.get_group(gid), self.get_member(gid, uid)
        except ClientError as exc:
            if not _is_condition_failed(exc):
                raise
            # Re-read to distinguish idempotent duplicate reveal from freeze/invalidation.
            g = self.get_group(gid)
            m = self.get_member(gid, uid)
            if not g:
                raise NotFound('Group not found') from exc
            if g.get('drawState') == 'FROZEN':
                raise Conflict('DRAW_FROZEN', 'This round is frozen and cannot reveal new assignments') from exc
            if g.get('drawState') == 'INVALIDATED':
                raise Conflict('DRAW_INVALIDATED', 'This draw version has been invalidated') from exc
            if int(g.get('drawVersion', 0)) == int(expected_version) and g.get('drawState') in ('SEALED', 'REVEALING') and m and m.get('hasRevealed'):
                return g, m
            raise Conflict('DRAW_STATE_CHANGED', 'The draw state changed concurrently; please refresh and try again') from exc

    def transition_to_invalidated_atomic(self, gid, expected_version, updated_at):
        try:
            self.groups.update_item(
                Key={'groupId': gid},
                UpdateExpression='SET drawState = :inv, updatedAt = :now',
                ConditionExpression=(
                    'attribute_exists(groupId) AND drawVersion = :v AND drawState = :sealed AND '
                    '(attribute_not_exists(revealedCount) OR revealedCount = :zero)'
                ),
                ExpressionAttributeValues={
                    ':inv': 'INVALIDATED',
                    ':now': updated_at,
                    ':v': int(expected_version),
                    ':sealed': 'SEALED',
                    ':zero': 0,
                },
            )
            return True
        except ClientError as exc:
            if _is_condition_failed(exc):
                return False
            raise

    def freeze_group_atomic(self, gid, updated_at):
        response = self.groups.update_item(
            Key={'groupId': gid},
            UpdateExpression='SET drawState = :frozen, #s = :frozen, updatedAt = :now',
            ExpressionAttributeNames={'#s': 'status'},
            ExpressionAttributeValues={':frozen': 'FROZEN', ':now': updated_at},
            ReturnValues='ALL_NEW',
        )
        return _normalize(response.get('Attributes', {}))

    def get_assignment(self, gid, version, giver):
        item = self.assignments.get_item(
            Key={'groupId': gid, 'assignmentKey': f'VERSION#{version:06d}#GIVER#{giver}'},
            ConsistentRead=True,
        ).get('Item')
        return _normalize(item) if item else None

    def delete_assignments(self, gid, version):
        args = {
            'KeyConditionExpression': Key('groupId').eq(gid)
            & Key('assignmentKey').begins_with(f'VERSION#{version:06d}#')
        }
        items = []
        while True:
            response = self.assignments.query(**args)
            items.extend(response.get('Items', []))
            key = response.get('LastEvaluatedKey')
            if not key:
                break
            args['ExclusiveStartKey'] = key
        with self.assignments.batch_writer() as batch:
            for item in items:
                batch.delete_item(Key={'groupId': gid, 'assignmentKey': item['assignmentKey']})

    def transfer_organizer(self, gid, expected_organizer, new_organizer, updated_at):
        try:
            response = self.groups.update_item(
                Key={'groupId': gid},
                UpdateExpression='SET organizerId = :new, updatedAt = :ts',
                ConditionExpression='attribute_exists(groupId) AND organizerId = :old',
                ExpressionAttributeValues={':new': new_organizer, ':old': expected_organizer, ':ts': updated_at},
                ReturnValues='ALL_NEW',
            )
            return _normalize(response.get('Attributes', {}))
        except ClientError as exc:
            if _is_condition_failed(exc):
                raise Conflict('ORGANIZER_CHANGED', 'The organiser changed; refresh and try again') from exc
            raise

    def delete_group(self, gid, organizer_id):
        # Remove the group first so it disappears for everyone straight away, then clean up its rows.
        try:
            self.groups.delete_item(
                Key={'groupId': gid},
                ConditionExpression='attribute_exists(groupId) AND organizerId = :org',
                ExpressionAttributeValues={':org': organizer_id},
            )
        except ClientError as exc:
            if _is_condition_failed(exc):
                raise Forbidden('Only the organiser can delete the group') from exc
            raise
        for member in self.list_members(gid):
            self.members.delete_item(Key={'groupId': gid, 'userId': member['userId']})
        args = {'KeyConditionExpression': Key('groupId').eq(gid), 'ConsistentRead': True}
        keys = []
        while True:
            response = self.assignments.query(**args)
            keys.extend(response.get('Items', []))
            last = response.get('LastEvaluatedKey')
            if not last:
                break
            args['ExclusiveStartKey'] = last
        with self.assignments.batch_writer() as batch:
            for item in keys:
                batch.delete_item(Key={'groupId': gid, 'assignmentKey': item['assignmentKey']})
