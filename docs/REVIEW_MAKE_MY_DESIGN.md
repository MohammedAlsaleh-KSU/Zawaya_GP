# Make My Design – Code vs Reality Review

## Intended flow (reality)

1. **Customer** posts a design request (sketch, description, budget).
2. **Designer** sees open requests and submits a proposal (price, time, message).
3. **Customer** sees "My Requests" and the proposals received.
4. **Customer** accepts one proposal → that offer is accepted, request goes "in progress".

---

## What matches the reality

| Area | Status | Notes |
|------|--------|--------|
| **Models** | OK | `DesignRequest` (customer, sketch, description, budget, status), `Proposal` (request, designer, price, time, message, status). `related_name='proposals'` so serializer nesting works. |
| **Create request** | OK | Only customers (IsCustomer). Customer profile from `request.user`; correct. |
| **List open requests** | OK | Only designers (IsDesigner). Filter `status='open'`. After accept, request becomes `in_progress` so it disappears from open list. |
| **Submit offer** | OK | Only designers (IsDesigner). Designer set from `request.user`; client sends request id, price, time, message. |
| **My Requests** | OK | Only customers (IsCustomer). Filter by `customer=current_customer`. Response includes nested `proposals`. |
| **Accept offer** | OK | Only customers (IsCustomer). Check that `design_request.customer == current_customer`. Sets proposal `accepted`, request `in_progress`. |
| **Permissions** | OK | IsCustomer / IsDesigner use `user.is_customer` / `user.is_designer`. Correct. |
| **URLs** | OK | Paths and view names are consistent; `proposal_id` in path matches view. |

---

## Gaps / improvements (logic vs reality)

### 1. Customer cannot see *who* made each proposal (designer missing in API)

- **Reality:** Customer must know which designer sent each offer to choose.
- **Code:** `ProposalSerializer` has `fields = ['id', 'request', 'price', 'expected_time', 'message', 'status']` — no `designer` or designer name.
- **Effect:** In "My Requests", customer sees price/time/message but not the designer.
- **Fix:** Add a read-only designer field to the proposal response (e.g. `designer_id` and/or `designer_username`).

### 2. Accept offer: no check if already accepted or request closed

- **Reality:** You should not accept an offer twice, or accept when the request is already in progress.
- **Code:** `AcceptOfferView` does not check `proposal.status` or `design_request.status`.
- **Effect:** Same proposal could be "accepted" again; or a second proposal could be accepted after the first (overwriting).
- **Fix:** Before updating:
  - Require `design_request.status == 'open'` and `proposal.status == 'pending'`.
  - Return 400 with a clear message if not (e.g. "This request is already in progress" or "This offer was already accepted").

### 3. (Optional) Other proposals when one is accepted

- **Reality:** When customer accepts one offer, other proposals for that request are effectively "rejected".
- **Code:** Only the chosen proposal and the request status are updated; other proposals stay `pending`.
- **Effect:** Data is still consistent; UI can treat "non-accepted proposals on an in_progress request" as rejected. Optional: explicitly set other proposals to e.g. `rejected` when one is accepted.

---

## User / role note (users app)

- Registration allows multiple roles (`is_customer`, `is_designer`, `is_vendor`).
- The `create_user_profile` signal creates **only one** profile (first match: customer → designer → vendor).
- So a user with both `is_customer` and `is_designer` True gets only one profile. For "Make My Design" this is acceptable if you assume one role per user in practice.

---

## Summary

- **Core logic matches reality:** create request (customer), list open (designer), submit offer (designer), my requests (customer), accept offer (customer), permissions and URLs are correct.
- **Recommended fixes:**  
  1) Expose designer (id/username) in proposal API for "My Requests".  
  2) In `AcceptOfferView`, validate `design_request.status == 'open'` and `proposal.status == 'pending'` and return 400 otherwise.
