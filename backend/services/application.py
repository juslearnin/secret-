"""Use-case layer for the Secret Santa API."""
from datetime import date, datetime, timezone
import secrets
import string
from uuid import uuid4
from backend.errors import AppError, Conflict, Forbidden, NotFound
from backend.services.matching import generate_assignments, NoValidMatching, InvalidMatchingInput

_INVITE_ALPHABET = string.ascii_uppercase + string.digits


def now():
    return datetime.now(timezone.utc).isoformat()


def _invite_code(length=10):
    return ''.join(secrets.choice(_INVITE_ALPHABET) for _ in range(length))


def _valid_date(value):
    if not isinstance(value, str):
        return False
    try:
        date.fromisoformat(value)
        return True
    except ValueError:
        return False


def _as_int(value, default=0):
    if value is None:
        return default
    return int(value)


class SecretSantaService:
    def __init__(self, repo):
        self.repo = repo

    def profile(self, uid, body):
        name = (body.get('name') or '').strip()
        email = (body.get('email') or '').strip().lower()
        if not name or not email:
            raise AppError('VALIDATION_ERROR', 'name and email are required', 400)
        existing = self.repo.get_user(uid) or {'userId': uid, 'createdAt': now()}
        existing.update({'name': name, 'email': email, 'updatedAt': now()})
        self.repo.put_user(existing)
        return {'message': 'Profile created successfully', 'user': {k: existing[k] for k in ('userId', 'name', 'email')}}

    def _group_member(self, gid, uid):
        group = self.repo.get_group(gid)
        if not group:
            raise NotFound('Group not found')
        member = self.repo.get_member(gid, uid)
        if not member or member.get('status') != 'ACTIVE':
            raise Forbidden('You are not an active member of this group')
        return group, member

    def create_group(self, uid, body):
        name = (body.get('name') or '').strip()
        lo = body.get('budgetMin')
        hi = body.get('budgetMax')
        exchange_date = body.get('exchangeDate')
        if not name or type(lo) is not int or type(hi) is not int or lo < 0 or hi < lo or not _valid_date(exchange_date):
            raise AppError('VALIDATION_ERROR', 'name, valid budgetMin/budgetMax and exchangeDate are required', 400)
        deadline = body.get('deadline')
        if deadline is not None and deadline != '' and not _valid_date(deadline):
            raise AppError('VALIDATION_ERROR', 'deadline must use YYYY-MM-DD', 400)

        gid = 'grp_' + uuid4().hex
        ts = now()
        group = {
            'groupId': gid,
            'name': name,
            'budgetMin': lo,
            'budgetMax': hi,
            'exchangeDate': exchange_date,
            'organizerId': uid,
            'inviteCode': _invite_code(),
            'status': 'OPEN',
            'drawVersion': 0,
            'drawState': 'NOT_STARTED',
            'revealedCount': 0,
            'createdAt': ts,
            'updatedAt': ts,
        }
        if deadline:
            group['deadline'] = deadline
        member = {
            'groupId': gid,
            'userId': uid,
            'status': 'ACTIVE',
            'wishlist': [],
            'interests': [],
            'dislikes': [],
            'restrictedUsers': [],
            'joinedAt': ts,
            'userIndexPk': 'USER#' + uid,
            'userIndexSk': 'GROUP#' + gid,
        }
        self.repo.create_group_atomic(group, member)
        return {'message': 'Group created successfully', 'group': self._group_public(group, True)}

    def _group_public(self, g, organizer=False):
        out = {}
        for k in ('groupId', 'name', 'budgetMin', 'budgetMax', 'exchangeDate', 'deadline', 'organizerId', 'status', 'drawVersion', 'drawState'):
            if k in g and g[k] is not None:
                out[k] = _as_int(g[k]) if k in ('budgetMin', 'budgetMax', 'drawVersion') else g[k]
        if organizer and g.get('inviteCode'):
            out['inviteCode'] = g.get('inviteCode')
        return out

    def list_groups(self, uid):
        groups = []
        for g in self.repo.list_groups_for_user(uid):
            item = self._group_public(g)
            active = [m for m in self.repo.list_members(g['groupId']) if m.get('status') == 'ACTIVE']
            item['participantCount'] = len(active)
            item['isOrganizer'] = g.get('organizerId') == uid
            groups.append(item)
        return {'groups': groups}

    def group_details(self, gid, uid):
        g, m = self._group_member(gid, uid)
        members = self.repo.list_members(gid)
        participants = []
        for item in members:
            if item.get('status') == 'ACTIVE':
                user = self.repo.get_user(item['userId']) or {}
                participants.append({'userId': item['userId'], 'name': user.get('name', '')})
        is_org = uid == g['organizerId']
        result = self._group_public(g, is_org)
        result.update(
            {
                'settings': {
                    'budgetMin': _as_int(g.get('budgetMin')),
                    'budgetMax': _as_int(g.get('budgetMax')),
                    'exchangeDate': g.get('exchangeDate'),
                    'deadline': g.get('deadline'),
                },
                'participantCount': len(participants),
                'membershipStatus': m['status'],
                'isOrganizer': is_org,
                'participants': participants,
                'myData': {
                    'wishlist': m.get('wishlist', []),
                    'interests': m.get('interests', []),
                    'dislikes': m.get('dislikes', []),
                    'restrictions': m.get('restrictedUsers', []),
                },
            }
        )
        return result

    def lookup_group_by_invite(self, uid, body):
        raw_code = body.get('inviteCode') if isinstance(body, dict) else None
        invite_code = raw_code.strip().upper() if isinstance(raw_code, str) else ''
        if not invite_code:
            raise AppError('VALIDATION_ERROR', 'inviteCode is required', 400)
        for g in self.repo.scan_groups():
            if g.get('status') == 'OPEN' and str(g.get('inviteCode', '')).upper() == invite_code:
                return {'groupId': g['groupId'], 'name': g['name']}
        raise NotFound('Group not found for that invitation code')

    def join_group(self, gid, uid, body):
        raw_code = body.get('inviteCode')
        invite_code = raw_code.strip().upper() if isinstance(raw_code, str) else ''
        if not invite_code:
            raise Forbidden('Invalid invitation code')
        g = self.repo.get_group(gid)
        if not g:
            raise NotFound('Group not found')
        stored_code = str(g.get('inviteCode', '')).upper()
        if invite_code != stored_code:
            raise Forbidden('Invalid invitation code')
        member = {
            'groupId': gid,
            'userId': uid,
            'status': 'ACTIVE',
            'wishlist': [],
            'interests': [],
            'dislikes': [],
            'restrictedUsers': [],
            'joinedAt': now(),
            'userIndexPk': 'USER#' + uid,
            'userIndexSk': 'GROUP#' + gid,
        }
        self.repo.join_group_atomic(gid, uid, member, g.get('inviteCode'))
        return {'message': 'Successfully joined group', 'groupId': gid, 'userId': uid, 'status': 'ACTIVE'}

    def leave_group(self, gid, uid):
        g, _ = self._group_member(gid, uid)
        if g['organizerId'] == uid:
            raise Conflict('ORGANIZER_CANNOT_LEAVE', 'Transfer organiser responsibility before leaving')
        self.repo.mark_member_left(gid, uid, now())
        if g.get('drawState') in ('SEALED', 'REVEALING', 'FROZEN'):
            result = self._handle_dropout(g, uid)
            return {'message': 'Successfully left the group', 'groupId': gid, 'status': 'LEFT', **result}
        return {'message': 'Successfully left the group', 'groupId': gid, 'status': 'LEFT'}

    def transfer_organizer(self, gid, uid, body):
        g, _ = self._group_member(gid, uid)
        if g['organizerId'] != uid:
            raise Forbidden('Only the organiser can hand over the group')
        target = body.get('userId')
        if not isinstance(target, str) or not target.strip():
            raise AppError('VALIDATION_ERROR', 'userId of the new organiser is required', 400)
        target = target.strip()
        if target == uid:
            raise AppError('VALIDATION_ERROR', 'Choose someone other than yourself', 400)
        member = self.repo.get_member(gid, target)
        if not member or member.get('status') != 'ACTIVE':
            raise NotFound('Active participant not found')
        self.repo.transfer_organizer(gid, uid, target, now())
        return {'message': 'Organiser role handed over', 'groupId': gid, 'organizerId': target}

    def delete_group(self, gid, uid):
        g, _ = self._group_member(gid, uid)
        if g['organizerId'] != uid:
            raise Forbidden('Only the organiser can delete the group')
        self.repo.delete_group(gid, uid)
        return {'message': 'Group deleted', 'groupId': gid}

    def update_settings(self, gid, uid, body):
        g, _ = self._group_member(gid, uid)
        if g['organizerId'] != uid:
            raise Forbidden('Only the organiser can update group settings')
        if g.get('drawState') in ('SEALED', 'REVEALING', 'FROZEN'):
            raise Conflict('DRAW_ALREADY_STARTED', 'Settings cannot change after the draw')
        current_lo = _as_int(g.get('budgetMin'))
        current_hi = _as_int(g.get('budgetMax'))
        lo = body.get('budgetMin', current_lo)
        hi = body.get('budgetMax', current_hi)
        if type(lo) is not int or type(hi) is not int or lo < 0 or hi < lo:
            raise AppError('VALIDATION_ERROR', 'Invalid budget range', 400)
        updates = {'budgetMin': lo, 'budgetMax': hi, 'updatedAt': now()}
        for key in ('exchangeDate', 'deadline'):
            if key in body and body[key] is not None and body[key] != '':
                if not _valid_date(body[key]):
                    raise AppError('VALIDATION_ERROR', f'{key} must use YYYY-MM-DD', 400)
                updates[key] = body[key]
        updated = self.repo.update_group_if_unlocked(gid, _as_int(g.get('drawVersion', 0)), updates)
        return {'message': 'Group settings updated successfully', 'group': self._group_public(updated, True)}

    def update_wishlist(self, gid, uid, body):
        g, _ = self._group_member(gid, uid)
        if g.get('drawState') in ('SEALED', 'REVEALING', 'FROZEN'):
            raise Conflict('WISHLIST_LOCKED', 'Wishlists are locked after the draw')
        updates = {}
        for key in ('wishlist', 'interests', 'dislikes'):
            value = body.get(key, [])
            if not isinstance(value, list) or any(not isinstance(x, str) for x in value):
                raise AppError('VALIDATION_ERROR', f'{key} must be a list of strings', 400)
            updates[key] = [x.strip() for x in value if x.strip()]
        updated = self.repo.update_member_if_unlocked(
            gid,
            uid,
            _as_int(g.get('drawVersion', 0)),
            updates,
            conflict_code='WISHLIST_LOCKED',
            conflict_message='Wishlists are locked after the draw',
        )
        return {
            'message': 'Wishlist updated successfully',
            'wishlist': updated.get('wishlist', []),
            'interests': updated.get('interests', []),
            'dislikes': updated.get('dislikes', []),
        }

    def update_restrictions(self, gid, uid, body):
        g, _ = self._group_member(gid, uid)
        if g.get('drawState') in ('SEALED', 'REVEALING', 'FROZEN'):
            raise Conflict('RESTRICTIONS_LOCKED', 'Restrictions are locked after the draw')
        ids = body.get('restrictedUsers')
        if not isinstance(ids, list) or any(not isinstance(x, str) for x in ids):
            raise AppError('VALIDATION_ERROR', 'restrictedUsers must be a list of user IDs', 400)
        deduped = list(dict.fromkeys(x.strip() for x in ids if x.strip()))
        active = {x['userId'] for x in self.repo.list_members(gid) if x.get('status') == 'ACTIVE'}
        if uid in deduped or not set(deduped).issubset(active):
            raise AppError('INVALID_RESTRICTIONS', 'Restrictions must reference other active group members', 400)
        updated = self.repo.update_member_if_unlocked(
            gid,
            uid,
            _as_int(g.get('drawVersion', 0)),
            {'restrictedUsers': deduped},
            conflict_code='RESTRICTIONS_LOCKED',
            conflict_message='Restrictions are locked after the draw',
        )
        return {'message': 'Restrictions updated successfully', 'restrictedUsers': updated.get('restrictedUsers', [])}

    def draw(self, gid, uid):
        g, _ = self._group_member(gid, uid)
        if g['organizerId'] != uid:
            raise Forbidden('Only the organiser can generate the draw')
        if g.get('drawState') in ('SEALED', 'REVEALING', 'FROZEN'):
            raise Conflict('DRAW_ALREADY_EXISTS', 'A draw already exists for this group')
        members = [m for m in self.repo.list_members(gid) if m.get('status') == 'ACTIVE']
        ids = [m['userId'] for m in members]
        if len(ids) < 3:
            raise AppError('NOT_ENOUGH_PARTICIPANTS', 'At least 3 active participants are required', 400)
        restrictions = {m['userId']: [x for x in m.get('restrictedUsers', []) if x in ids] for m in members}
        try:
            mapping = generate_assignments(ids, restrictions)
        except (NoValidMatching, InvalidMatchingInput) as exc:
            raise AppError('NO_VALID_MATCHING', str(exc), 400)
        current_version = _as_int(g.get('drawVersion', 0))
        new_version = current_version + 1
        ts = now()
        self.repo.publish_draw_atomic(
            gid,
            expected_version=current_version,
            expected_states=('NOT_STARTED', 'INVALIDATED'),
            new_version=new_version,
            mapping=mapping,
            group_updates={
                'drawVersion': new_version,
                'drawState': 'SEALED',
                'status': 'DRAWN',
                'revealedCount': 0,
                'drawCreatedAt': ts,
                'updatedAt': ts,
            },
        )
        return {
            'message': 'Secret Santa draw generated successfully',
            'groupId': gid,
            'drawVersion': new_version,
            'status': 'SEALED',
            'participantCount': len(ids),
        }

    def reveal(self, gid, uid):
        g, _ = self._group_member(gid, uid)
        state = g.get('drawState', 'NOT_STARTED')
        if state == 'NOT_STARTED':
            raise Conflict('DRAW_NOT_STARTED', 'The Secret Santa draw has not been generated yet')
        if state == 'INVALIDATED':
            raise Conflict('DRAW_INVALIDATED', 'This draw version has been invalidated')
        if state == 'FROZEN':
            raise Conflict('DRAW_FROZEN', 'This round is frozen and cannot reveal new assignments')
        version = _as_int(g.get('drawVersion', 0))
        assignment = self.repo.get_assignment(gid, version, uid)
        if not assignment:
            raise NotFound('Assignment not found for this draw version')
        updated_group, _ = self.repo.record_reveal_atomic(gid, uid, version, now())
        receiver = self.repo.get_user(assignment['receiverId']) or {}
        receiver_member = self.repo.get_member(gid, assignment['receiverId']) or {}
        return {
            'groupId': gid,
            'drawVersion': _as_int(updated_group.get('drawVersion', version)),
            'recipient': {
                'userId': assignment['receiverId'],
                'name': receiver.get('name', ''),
                'wishlist': receiver_member.get('wishlist', []),
                'interests': receiver_member.get('interests', []),
                'dislikes': receiver_member.get('dislikes', []),
            },
        }

    def dropout(self, gid, uid, body):
        g, _ = self._group_member(gid, uid)
        if g['organizerId'] != uid:
            raise Forbidden('Only the organiser can manage participant dropouts')
        target = body.get('userId')
        if not isinstance(target, str) or not target.strip():
            raise AppError('VALIDATION_ERROR', 'userId of the participant is required', 400)
        target = target.strip()
        if target == g['organizerId']:
            raise Conflict('ORGANIZER_CANNOT_DROP', 'The organiser cannot be removed')
        m = self.repo.get_member(gid, target)
        if not m or m.get('status') != 'ACTIVE':
            raise NotFound('Active participant not found')
        self.repo.mark_member_left(gid, target, now(), reason=str(body.get('reason', ''))[:300])
        result = self._handle_dropout(g, target)
        return {'message': 'Participant dropout handled successfully', 'groupId': gid, **result}

    def _handle_dropout(self, g, target):
        gid = g['groupId']
        # Re-read the freshest state before deciding between regeneration and freeze.
        fresh = self.repo.get_group(gid) or g
        state = fresh.get('drawState', 'NOT_STARTED')
        version = _as_int(fresh.get('drawVersion', 0))
        if state == 'NOT_STARTED':
            return {'drawVersion': version, 'status': 'PARTICIPANT_REMOVED'}
        if state == 'INVALIDATED':
            return {'drawVersion': version, 'status': 'PARTICIPANT_REMOVED'}
        if _as_int(fresh.get('revealedCount', 0)) > 0 or state in ('REVEALING', 'FROZEN'):
            self.repo.freeze_group_atomic(gid, now())
            return {'drawVersion': version, 'status': 'FROZEN'}

        # Atomically claim the SEALED -> INVALIDATED transition only if revealedCount is still 0.
        if not self.repo.transition_to_invalidated_atomic(gid, version, now()):
            self.repo.freeze_group_atomic(gid, now())
            return {'drawVersion': version, 'status': 'FROZEN'}

        members = [m for m in self.repo.list_members(gid) if m.get('status') == 'ACTIVE']
        ids = [m['userId'] for m in members]
        if len(ids) < 3:
            self.repo.update_group_if_unlocked(gid, version, {'drawState': 'INVALIDATED', 'status': 'OPEN', 'updatedAt': now()})
            return {'drawVersion': version, 'status': 'REGENERATION_FAILED'}

        restrictions = {m['userId']: [x for x in m.get('restrictedUsers', []) if x in ids] for m in members}
        try:
            mapping = generate_assignments(ids, restrictions)
        except (NoValidMatching, InvalidMatchingInput):
            self.repo.update_group_if_unlocked(gid, version, {'drawState': 'INVALIDATED', 'status': 'OPEN', 'updatedAt': now()})
            return {'drawVersion': version, 'status': 'REGENERATION_FAILED'}

        new_version = version + 1
        ts = now()
        self.repo.publish_draw_atomic(
            gid,
            expected_version=version,
            expected_states=('INVALIDATED',),
            new_version=new_version,
            mapping=mapping,
            group_updates={
                'drawVersion': new_version,
                'drawState': 'SEALED',
                'status': 'DRAWN',
                'revealedCount': 0,
                'drawCreatedAt': ts,
                'updatedAt': ts,
            },
        )
        return {'drawVersion': new_version, 'status': 'REGENERATED'}
