"""End-to-end service and Lambda handler tests using MemoryRepository."""
import json
import os
import sys
import unittest
from concurrent.futures import ThreadPoolExecutor
from decimal import Decimal
from unittest.mock import patch

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)

from backend.api import handler
from backend.errors import AppError, Conflict, Forbidden, NotFound
from backend.repositories.memory import MemoryRepository
from backend.services.matching import generate_assignments
from backend.services.application import SecretSantaService
from backend.services.matching import validate_assignment


def make_event(method, path, body=None, token='tok-org', stage='v1', query=None, origin='http://127.0.0.1:3000'):
    headers = {'origin': origin}
    if token is not None:
        headers['Authorization'] = f'Bearer {token}'
    event = {
        'rawPath': f'/{stage}{path}' if stage and stage != '$default' else path,
        'requestContext': {'stage': stage, 'http': {'method': method}},
        'headers': headers,
    }
    if body is not None:
        event['body'] = json.dumps(body)
    if query:
        event['queryStringParameters'] = query
    return event


class SecretSantaBackendTests(unittest.TestCase):
    def setUp(self):
        self.repo = MemoryRepository()
        self.svc = SecretSantaService(self.repo)
        self.env = {
            'CORS_ORIGIN': 'http://127.0.0.1:3000,https://feature.example.amplifyapp.com',
        }
        self.token_map = {
            'tok-u1': {'sub': 'u1', 'token_use': 'access'},
            'tok-u2': {'sub': 'u2', 'token_use': 'access'},
            'tok-u3': {'sub': 'u3', 'token_use': 'access'},
            'tok-u4': {'sub': 'u4', 'token_use': 'access'},
            'tok-out': {'sub': 'outsider', 'token_use': 'access'},
        }

    def _call(self, method, path, body=None, token='tok-u1', stage='v1', query=None, origin='http://127.0.0.1:3000'):
        def fake_verify(t):
            if t not in self.token_map:
                from backend.errors import Unauthorized
                raise Unauthorized()
            return self.token_map[t]

        with (
            patch.dict(os.environ, self.env, clear=False),
            patch.object(handler, 'service', return_value=self.svc),
            patch.object(handler, 'verify_access_token', side_effect=fake_verify),
        ):
            resp = handler.lambda_handler(make_event(method, path, body, token, stage, query, origin), None)
        payload = json.loads(resp['body']) if resp['body'] else {}
        return resp['statusCode'], payload, resp['headers']

    def _bootstrap_group(self, count=4):
        for i in range(1, count + 1):
            st, _, _ = self._call('POST', '/auth/profile', {'name': f'User {i}', 'email': f'u{i}@example.com'}, token=f'tok-u{i}')
            self.assertEqual(st, 201)
        st, created, _ = self._call(
            'POST',
            '/groups',
            {'name': 'Winter Office', 'budgetMin': 20, 'budgetMax': 60, 'exchangeDate': '2026-12-24'},
            token='tok-u1',
        )
        self.assertEqual(st, 201)
        gid = created['group']['groupId']
        code = created['group']['inviteCode']
        for i in range(2, count + 1):
            st, _, _ = self._call('POST', f'/groups/{gid}/join', {'inviteCode': code}, token=f'tok-u{i}')
            self.assertEqual(st, 200)
        return gid, code

    def test_unauthorized_and_invalid_token_rejected(self):
        st, body, _ = self._call('GET', '/groups', token=None)
        self.assertEqual(st, 401)
        self.assertFalse(body['success'])
        self.assertEqual(body['error']['code'], 'UNAUTHORIZED')

        st, body, _ = self._call('GET', '/groups', token='bad-token')
        self.assertEqual(st, 401)
        self.assertEqual(body['error']['code'], 'UNAUTHORIZED')

    def test_cors_allowlist_and_preflight(self):
        st, _, hdrs = self._call('OPTIONS', '/groups', token=None, origin='https://feature.example.amplifyapp.com')
        self.assertEqual(st, 204)
        self.assertEqual(hdrs['Access-Control-Allow-Origin'], 'https://feature.example.amplifyapp.com')

        st, _, hdrs = self._call('OPTIONS', '/groups', token=None, origin='https://evil.example.com')
        self.assertEqual(st, 204)
        self.assertNotEqual(hdrs['Access-Control-Allow-Origin'], 'https://evil.example.com')

    def test_stage_prefix_stripping_and_full_happy_path(self):
        gid, code = self._bootstrap_group(4)

        # Lookup works case-insensitively and does not leak invite code or non-members
        st, lookup, _ = self._call('GET', '/groups/lookup', query={'inviteCode': code.lower()}, token='tok-out')
        self.assertEqual(st, 200)
        self.assertEqual(lookup['groupId'], gid)
        self.assertNotIn('inviteCode', lookup)

        # Outsider cannot read group details
        st, err, _ = self._call('GET', f'/groups/{gid}', token='tok-out')
        self.assertEqual(st, 403)
        self.assertEqual(err['error']['code'], 'FORBIDDEN')

        # List groups omits inviteCode
        st, lst, _ = self._call('GET', '/groups', token='tok-u1')
        self.assertEqual(st, 200)
        self.assertEqual(len(lst['groups']), 1)
        self.assertNotIn('inviteCode', lst['groups'][0])

        # Group details: inviteCode only for organizer; myData private to caller
        st, org_detail, _ = self._call('GET', f'/groups/{gid}', token='tok-u1')
        self.assertEqual(st, 200)
        self.assertEqual(org_detail['inviteCode'], code)
        self.assertTrue(org_detail['isOrganizer'])

        st, mem_detail, _ = self._call('GET', f'/groups/{gid}', token='tok-u2')
        self.assertEqual(st, 200)
        self.assertNotIn('inviteCode', mem_detail)
        self.assertFalse(mem_detail['isOrganizer'])

        # Wishlist update & privacy
        st, wl, _ = self._call(
            'PUT',
            f'/groups/{gid}/wishlist',
            {'wishlist': ['Wool scarf', '  '], 'interests': ['coffee'], 'dislikes': ['candles']},
            token='tok-u2',
        )
        self.assertEqual(st, 200)
        self.assertEqual(wl['wishlist'], ['Wool scarf'])

        st, org_detail2, _ = self._call('GET', f'/groups/{gid}', token='tok-u1')
        self.assertEqual(org_detail2['myData']['wishlist'], [])
        st, mem_detail2, _ = self._call('GET', f'/groups/{gid}', token='tok-u2')
        self.assertEqual(mem_detail2['myData']['wishlist'], ['Wool scarf'])

        # Restrictions using userIds (self-restriction rejected)
        st, err, _ = self._call('PUT', f'/groups/{gid}/restrictions', {'restrictedUsers': ['u2']}, token='tok-u2')
        self.assertEqual(st, 400)
        self.assertEqual(err['error']['code'], 'INVALID_RESTRICTIONS')

        st, rest, _ = self._call('PUT', f'/groups/{gid}/restrictions', {'restrictedUsers': ['u3']}, token='tok-u2')
        self.assertEqual(st, 200)
        self.assertEqual(rest['restrictedUsers'], ['u3'])

        # Non-organizer cannot update settings or draw
        st, err, _ = self._call('PUT', f'/groups/{gid}/settings', {'budgetMax': 80}, token='tok-u2')
        self.assertEqual(st, 403)
        st, err, _ = self._call('POST', f'/groups/{gid}/draw', {}, token='tok-u2')
        self.assertEqual(st, 403)

        # Decimal budget compatibility (as returned by DynamoDB)
        stored = self.repo.get_group(gid)
        stored['budgetMin'] = Decimal('20')
        stored['budgetMax'] = Decimal('60')
        self.repo.put_group(stored)
        st, upd, _ = self._call('PUT', f'/groups/{gid}/settings', {'deadline': '2026-12-20'}, token='tok-u1')
        self.assertEqual(st, 200)
        self.assertEqual(upd['group']['deadline'], '2026-12-20')
        self.assertEqual(upd['group']['budgetMin'], 20)

        # Reveal before draw fails with DRAW_NOT_STARTED
        st, err, _ = self._call('GET', f'/groups/{gid}/assignment', token='tok-u1')
        self.assertEqual(st, 409)
        self.assertEqual(err['error']['code'], 'DRAW_NOT_STARTED')

        # Draw succeeds and NEVER returns full assignment map
        st, drawn, _ = self._call('POST', f'/groups/{gid}/draw', {}, token='tok-u1')
        self.assertEqual(st, 200)
        self.assertEqual(drawn['status'], 'SEALED')
        self.assertNotIn('assignments', drawn)
        self.assertNotIn('mapping', drawn)

        # Repeat draw rejected
        st, err, _ = self._call('POST', f'/groups/{gid}/draw', {}, token='tok-u1')
        self.assertEqual(st, 409)
        self.assertEqual(err['error']['code'], 'DRAW_ALREADY_EXISTS')

        # Edits locked after draw
        st, err, _ = self._call('PUT', f'/groups/{gid}/wishlist', {'wishlist': ['New']}, token='tok-u2')
        self.assertEqual(st, 409)
        self.assertEqual(err['error']['code'], 'WISHLIST_LOCKED')

        st, err, _ = self._call('PUT', f'/groups/{gid}/restrictions', {'restrictedUsers': []}, token='tok-u2')
        self.assertEqual(st, 409)
        self.assertEqual(err['error']['code'], 'RESTRICTIONS_LOCKED')

        # Each participant reveals only their own recipient, respecting u2's restriction (u2 may not give to u3)
        mapping = {}
        for i in range(1, 5):
            st, rev, _ = self._call('GET', f'/groups/{gid}/assignment', token=f'tok-u{i}')
            self.assertEqual(st, 200)
            self.assertEqual(list(rev.keys()), ['success', 'groupId', 'drawVersion', 'recipient'])
            mapping[f'u{i}'] = rev['recipient']['userId']
            if rev['recipient']['userId'] == 'u2':
                self.assertEqual(rev['recipient']['wishlist'], ['Wool scarf'])
        self.assertTrue(validate_assignment(['u1', 'u2', 'u3', 'u4'], mapping, {'u2': ['u3']}))

        # Repeated reveal does not double-count revealedCount
        self.assertEqual(self.repo.get_group(gid)['revealedCount'], 4)
        st, _, _ = self._call('GET', f'/groups/{gid}/assignment', token='tok-u1')
        self.assertEqual(st, 200)
        self.assertEqual(self.repo.get_group(gid)['revealedCount'], 4)

    def test_dropout_before_reveal_regenerates_and_after_reveal_freezes(self):
        gid, _ = self._bootstrap_group(4)
        st, drawn, _ = self._call('POST', f'/groups/{gid}/draw', {}, token='tok-u1')
        self.assertEqual(drawn['drawVersion'], 1)

        # Dropout before any reveal invalidates v1 and regenerates v2 with 3 remaining
        st, drop, _ = self._call('POST', f'/groups/{gid}/dropout', {'userId': 'u4', 'reason': 'Travel'}, token='tok-u1')
        self.assertEqual(st, 200)
        self.assertEqual(drop['status'], 'REGENERATED')
        self.assertEqual(drop['drawVersion'], 2)

        # v1 remains archived in repo, v2 is active
        self.assertIsNotNone(self.repo.get_assignment(gid, 1, 'u1'))
        self.assertIsNotNone(self.repo.get_assignment(gid, 2, 'u1'))

        # Now one reveal happens -> state becomes REVEALING
        st, _, _ = self._call('GET', f'/groups/{gid}/assignment', token='tok-u1')
        self.assertEqual(st, 200)
        self.assertEqual(self.repo.get_group(gid)['drawState'], 'REVEALING')

        # Dropout after reveal freezes the round instead of regenerating
        st, drop2, _ = self._call('POST', f'/groups/{gid}/dropout', {'userId': 'u3'}, token='tok-u1')
        self.assertEqual(st, 200)
        self.assertEqual(drop2['status'], 'FROZEN')
        self.assertEqual(self.repo.get_group(gid)['drawState'], 'FROZEN')

        # Reveal after freeze is blocked
        st, err, _ = self._call('GET', f'/groups/{gid}/assignment', token='tok-u2')
        self.assertEqual(st, 409)
        self.assertEqual(err['error']['code'], 'DRAW_FROZEN')

    def test_dropout_below_three_returns_regeneration_failed(self):
        gid, _ = self._bootstrap_group(3)
        st, _, _ = self._call('POST', f'/groups/{gid}/draw', {}, token='tok-u1')
        self.assertEqual(st, 200)
        st, drop, _ = self._call('POST', f'/groups/{gid}/dropout', {'userId': 'u3'}, token='tok-u1')
        self.assertEqual(st, 200)
        self.assertEqual(drop['status'], 'REGENERATION_FAILED')
        self.assertEqual(self.repo.get_group(gid)['status'], 'OPEN')
        self.assertEqual(self.repo.get_group(gid)['drawState'], 'INVALIDATED')

    def test_list_includes_organiser_flag_and_participant_count(self):
        gid, _ = self._bootstrap_group(4)
        st, body, _ = self._call('GET', '/groups', token='tok-u1')
        self.assertEqual(st, 200)
        self.assertTrue(body['groups'][0]['isOrganizer'])
        self.assertEqual(body['groups'][0]['participantCount'], 4)
        st, body, _ = self._call('GET', '/groups', token='tok-u2')
        self.assertFalse(body['groups'][0]['isOrganizer'])

    def test_transfer_organiser_then_old_organiser_can_leave(self):
        gid, _ = self._bootstrap_group(4)
        st, body, _ = self._call('POST', f'/groups/{gid}/leave', token='tok-u1')
        self.assertEqual(st, 409)
        st, _, _ = self._call('POST', f'/groups/{gid}/transfer', {'userId': 'u2'}, token='tok-u2')
        self.assertEqual(st, 403)
        st, _, _ = self._call('POST', f'/groups/{gid}/transfer', {'userId': 'u1'}, token='tok-u1')
        self.assertEqual(st, 400)
        st, _, _ = self._call('POST', f'/groups/{gid}/transfer', {'userId': 'outsider'}, token='tok-u1')
        self.assertEqual(st, 404)
        st, body, _ = self._call('POST', f'/groups/{gid}/transfer', {'userId': 'u2'}, token='tok-u1')
        self.assertEqual(st, 200)
        self.assertEqual(body['organizerId'], 'u2')
        st, body, _ = self._call('GET', f'/groups/{gid}', token='tok-u2')
        self.assertTrue(body['isOrganizer'])
        st, _, _ = self._call('POST', f'/groups/{gid}/leave', token='tok-u1')
        self.assertEqual(st, 200)
        st, _, _ = self._call('POST', f'/groups/{gid}/draw', token='tok-u1')
        self.assertEqual(st, 403)

    def test_only_organiser_can_delete_group_and_everything_is_removed(self):
        gid, _ = self._bootstrap_group(4)
        st, _, _ = self._call('POST', f'/groups/{gid}/draw', token='tok-u1')
        self.assertEqual(st, 200)
        st, _, _ = self._call('DELETE', f'/groups/{gid}', token='tok-u2')
        self.assertEqual(st, 403)
        st, body, _ = self._call('DELETE', f'/groups/{gid}', token='tok-u1')
        self.assertEqual(st, 200)
        self.assertTrue(body['success'])
        st, _, _ = self._call('GET', f'/groups/{gid}', token='tok-u1')
        self.assertEqual(st, 404)
        st, body, _ = self._call('GET', '/groups', token='tok-u2')
        self.assertEqual(body['groups'], [])
        self.assertEqual(self.repo.assignments, {})
        self.assertEqual(self.repo.members, {})

    def test_concurrent_draws_only_one_wins(self):
        gid, _ = self._bootstrap_group(4)

        def run_draw(_):
            try:
                return self.svc.draw(gid, 'u1')
            except (Conflict, AppError) as exc:
                return exc

        with ThreadPoolExecutor(max_workers=5) as pool:
            results = list(pool.map(run_draw, range(5)))

        successes = [r for r in results if isinstance(r, dict)]
        conflicts = [r for r in results if isinstance(r, Conflict)]
        self.assertEqual(len(successes), 1)
        self.assertEqual(len(conflicts), 4)
        self.assertEqual(self.repo.get_group(gid)['drawVersion'], 1)


class DirectionalRestrictionTests(unittest.TestCase):
    def test_restriction_blocks_only_the_listing_giver(self):
        people = ['a', 'b']
        # a may not give to b, so the only valid pairing would be a->b/b->a: impossible for a.
        with self.assertRaises(Exception):
            generate_assignments(people, {'a': ['b']})
        # Three people: a blocks b. b->a must remain allowed.
        self.assertFalse(validate_assignment(['a', 'b', 'c'], {'a': 'b', 'b': 'c', 'c': 'a'}, {'a': ['b']}))
        self.assertTrue(validate_assignment(['a', 'b', 'c'], {'a': 'c', 'b': 'a', 'c': 'b'}, {'a': ['b']}))

    def test_mutual_blocks_still_respected_and_draw_succeeds(self):
        people = ['a', 'b', 'c', 'd']
        restrictions = {'a': ['b'], 'b': ['a']}
        for seed in range(50):
            mapping = generate_assignments(people, restrictions, seed=seed)
            self.assertNotEqual(mapping['a'], 'b')
            self.assertNotEqual(mapping['b'], 'a')

    def test_one_way_block_allows_reverse_pairing(self):
        # Only valid draw is the cycle a->c->b->a ... with a blocking b, b->a is the required edge.
        for seed in range(50):
            mapping = generate_assignments(['a', 'b', 'c'], {'a': ['b'], 'c': ['a']}, seed=seed)
            self.assertEqual(mapping, {'a': 'c', 'c': 'b', 'b': 'a'})


if __name__ == '__main__':
    unittest.main()
