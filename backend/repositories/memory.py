"""In-memory repository for local development and unit tests."""
from copy import deepcopy
from threading import RLock
from backend.errors import Conflict, Forbidden, NotFound


class MemoryRepository:
    def __init__(self):
        self.users, self.groups, self.members, self.assignments = {}, {}, {}, {}
        self._lock = RLock()

    def get_user(self, uid):
        with self._lock:
            return deepcopy(self.users.get(uid))

    def put_user(self, item):
        with self._lock:
            self.users[item['userId']] = deepcopy(item)

    def get_group(self, gid):
        with self._lock:
            return deepcopy(self.groups.get(gid))

    def put_group(self, item):
        with self._lock:
            self.groups[item['groupId']] = deepcopy(item)

    def create_group_atomic(self, group, member):
        with self._lock:
            gid = group['groupId']
            if gid in self.groups:
                raise Conflict('GROUP_EXISTS', 'Group already exists')
            self.groups[gid] = deepcopy(group)
            self.members[(gid, member['userId'])] = deepcopy(member)

    def list_members(self, gid):
        with self._lock:
            return [deepcopy(v) for (g, _), v in self.members.items() if g == gid]

    def get_member(self, gid, uid):
        with self._lock:
            return deepcopy(self.members.get((gid, uid)))

    def put_member(self, item):
        with self._lock:
            self.members[(item['groupId'], item['userId'])] = deepcopy(item)

    def join_group_atomic(self, gid, uid, member, invite_code):
        with self._lock:
            g = self.groups.get(gid)
            if not g:
                raise NotFound('Group not found')
            if not invite_code or g.get('inviteCode') != invite_code:
                raise Forbidden('Invalid invitation code')
            if g.get('status') != 'OPEN':
                raise Conflict('GROUP_NOT_OPEN', 'This group is no longer accepting participants')
            old = self.members.get((gid, uid))
            if old and old.get('status') == 'ACTIVE':
                raise Conflict('ALREADY_MEMBER', 'You have already joined this group')
            self.members[(gid, uid)] = deepcopy(member)

    def mark_member_left(self, gid, uid, left_at, reason=None):
        with self._lock:
            m = self.members.get((gid, uid))
            if not m or m.get('status') != 'ACTIVE':
                raise NotFound('Active participant not found')
            m['status'] = 'LEFT'
            m['leftAt'] = left_at
            if reason is not None:
                m['dropoutReason'] = reason
            return deepcopy(m)

    def update_group_if_unlocked(self, gid, expected_version, updates):
        with self._lock:
            g = self.groups.get(gid)
            if not g:
                raise NotFound('Group not found')
            if int(g.get('drawVersion', 0)) != int(expected_version) or g.get('drawState') in ('SEALED', 'REVEALING', 'FROZEN'):
                raise Conflict('DRAW_ALREADY_STARTED', 'Settings cannot change after the draw')
            g.update(deepcopy(updates))
            return deepcopy(g)

    def update_member_if_unlocked(self, gid, uid, expected_version, updates, conflict_code='STATE_LOCKED', conflict_message='Changes are locked after the draw'):
        with self._lock:
            g = self.groups.get(gid)
            if not g:
                raise NotFound('Group not found')
            if int(g.get('drawVersion', 0)) != int(expected_version) or g.get('drawState') in ('SEALED', 'REVEALING', 'FROZEN'):
                raise Conflict(conflict_code, conflict_message)
            m = self.members.get((gid, uid))
            if not m or m.get('status') != 'ACTIVE':
                raise Forbidden('You are not an active member of this group')
            m.update(deepcopy(updates))
            return deepcopy(m)

    def list_groups_for_user(self, uid):
        with self._lock:
            ids = [g for (g, u), m in self.members.items() if u == uid and m.get('status') == 'ACTIVE']
            return [deepcopy(self.groups[g]) for g in ids if g in self.groups]

    def scan_groups(self):
        with self._lock:
            return [deepcopy(g) for g in self.groups.values()]

    def put_assignments(self, gid, version, mapping):
        with self._lock:
            for giver, receiver in mapping.items():
                self.assignments[(gid, version, giver)] = {
                    'groupId': gid,
                    'drawVersion': version,
                    'giverId': giver,
                    'receiverId': receiver,
                }

    def publish_draw_atomic(self, gid, expected_version, expected_states, new_version, mapping, group_updates):
        with self._lock:
            g = self.groups.get(gid)
            if not g:
                raise NotFound('Group not found')
            current_state = g.get('drawState', 'NOT_STARTED')
            if int(g.get('drawVersion', 0)) != int(expected_version) or current_state not in expected_states:
                raise Conflict('DRAW_STATE_CHANGED', 'The draw state changed concurrently; please refresh and try again')
            for giver, receiver in mapping.items():
                self.assignments[(gid, new_version, giver)] = {
                    'groupId': gid,
                    'drawVersion': new_version,
                    'giverId': giver,
                    'receiverId': receiver,
                }
            g.update(deepcopy(group_updates))
            return deepcopy(g)

    def record_reveal_atomic(self, gid, uid, expected_version, revealed_at):
        with self._lock:
            g = self.groups.get(gid)
            if not g:
                raise NotFound('Group not found')
            state = g.get('drawState', 'NOT_STARTED')
            if state == 'NOT_STARTED':
                raise Conflict('DRAW_NOT_STARTED', 'The Secret Santa draw has not been generated yet')
            if state == 'INVALIDATED':
                raise Conflict('DRAW_INVALIDATED', 'This draw version has been invalidated')
            if state == 'FROZEN':
                raise Conflict('DRAW_FROZEN', 'This round is frozen and cannot reveal new assignments')
            if int(g.get('drawVersion', 0)) != int(expected_version):
                raise Conflict('DRAW_STATE_CHANGED', 'The draw version changed concurrently; please refresh and try again')
            m = self.members.get((gid, uid))
            if not m or m.get('status') != 'ACTIVE':
                raise Forbidden('You are not an active member of this group')
            if not m.get('hasRevealed'):
                m['hasRevealed'] = True
                m['revealedAt'] = revealed_at
                g['revealedCount'] = int(g.get('revealedCount', 0)) + 1
                g['drawState'] = 'REVEALING'
                g['updatedAt'] = revealed_at
            return deepcopy(g), deepcopy(m)

    def transition_to_invalidated_atomic(self, gid, expected_version, updated_at):
        with self._lock:
            g = self.groups.get(gid)
            if not g:
                return False
            if (
                int(g.get('drawVersion', 0)) != int(expected_version)
                or g.get('drawState') != 'SEALED'
                or int(g.get('revealedCount', 0)) != 0
            ):
                return False
            g['drawState'] = 'INVALIDATED'
            g['updatedAt'] = updated_at
            return True

    def freeze_group_atomic(self, gid, updated_at):
        with self._lock:
            g = self.groups.get(gid)
            if not g:
                raise NotFound('Group not found')
            g['drawState'] = 'FROZEN'
            g['status'] = 'FROZEN'
            g['updatedAt'] = updated_at
            return deepcopy(g)

    def get_assignment(self, gid, version, giver):
        with self._lock:
            return deepcopy(self.assignments.get((gid, version, giver)))

    def delete_assignments(self, gid, version):
        with self._lock:
            for key in list(self.assignments):
                if key[0] == gid and key[1] == version:
                    del self.assignments[key]

    def transfer_organizer(self, gid, expected_organizer, new_organizer, updated_at):
        with self._lock:
            g = self.groups.get(gid)
            if not g:
                raise NotFound('Group not found')
            if g.get('organizerId') != expected_organizer:
                raise Conflict('ORGANIZER_CHANGED', 'The organiser changed; refresh and try again')
            g['organizerId'] = new_organizer
            g['updatedAt'] = updated_at
            return deepcopy(g)

    def delete_group(self, gid, organizer_id):
        with self._lock:
            g = self.groups.get(gid)
            if not g:
                raise NotFound('Group not found')
            if g.get('organizerId') != organizer_id:
                raise Forbidden('Only the organiser can delete the group')
            del self.groups[gid]
            for key in [k for k in self.members if k[0] == gid]:
                del self.members[key]
            for key in [k for k in self.assignments if k[0] == gid]:
                del self.assignments[key]
