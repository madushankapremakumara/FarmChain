# Frontend ↔ Backend Gap Analysis

Comprehensive scan of the frontend codebase identifying where it doesn't use the intended backend functionality correctly.

---

## 🔴 Critical Issues

### 1. BuyerDashboard sends wrong payload for contact requests
**File:** [BuyerDashboard.tsx](file:///c:/Users/CyberFlex/Documents/Vishrawa%20Pvt%20Ltd/Task%2001/SupplyChain_Prototype/frontend/src/pages/BuyerDashboard.tsx#L62-L79)

The `handleRequestContact` function passes an **object with `buyer`, `farmer`, and `listing` fields** to `ChatService.createContactRequest()`:

```typescript
// BuyerDashboard.tsx line 69-73 — WRONG
await ChatService.createContactRequest({
  buyer: user.id,
  farmer: listing.farmer,
  listing: listing.id
});
```

But `api.ts` defines `createContactRequest` to accept only a **single `listingId: number`**:

```typescript
// api.ts line 275 — CORRECT
createContactRequest: async (listingId: number): Promise<ContactRequest> => {
  const { data } = await apiClient.post('/chat/requests/', { listing: listingId });
```

And the backend serializer (`ContactRequestSerializer`) **marks `buyer` and `farmer` as `read_only_fields`** — it only accepts `listing`. Sending extra fields won't error (they're silently ignored), but the **TypeScript type mismatch** means this is a runtime accident waiting to happen.

> [!CAUTION]
> `Listings.tsx` does it correctly on line 151 (`ChatService.createContactRequest(listing.id)`), proving this is an inconsistency within the frontend itself.

**Fix:** Change `BuyerDashboard.tsx` to call `ChatService.createContactRequest(listing.id)` instead of passing an object.

---

### 2. Notification API response shape mismatch
**File:** [api.ts](file:///c:/Users/CyberFlex/Documents/Vishrawa%20Pvt%20Ltd/Task%2001/SupplyChain_Prototype/frontend/src/services/api.ts#L366-L378)

The frontend `NotificationService.getNotifications()` expects to receive `Notification[]` directly:

```typescript
getNotifications: async (): Promise<Notification[]> => {
  const { data } = await apiClient.get<Notification[]>('/notifications/');
  return data;
},
```

But the backend wraps the response in an **envelope object**:

```python
# notifications/views.py line 15-19
def list(self, request, *args, **kwargs):
    qs = self.get_queryset()
    serializer = self.get_serializer(qs, many=True)
    unread_count = qs.filter(is_read=False).count()
    return Response({"notifications": serializer.data, "unread_count": unread_count})
```

The actual response is `{ notifications: [...], unread_count: N }`, not `Notification[]`. Any consumer of this service will get the **wrong shape** and notifications will never render.

> [!IMPORTANT]
> This is the biggest silent failure: the frontend has the `NotificationService` defined but **no component consumes it**. When someone does add notification rendering, it will break immediately unless the response extraction is fixed.

**Fix:** Update `getNotifications()` to return `{ notifications: Notification[], unread_count: number }` or extract `data.notifications`.

---

### 3. No notification bell / notification consumption anywhere in the UI
**Files:** [Navbar.tsx](file:///c:/Users/CyberFlex/Documents/Vishrawa%20Pvt%20Ltd/Task%2001/SupplyChain_Prototype/frontend/src/components/Navbar.tsx), all dashboards

The backend now fully generates notifications for:
- New contact requests (→ farmer)
- Contact request responses (→ buyer)
- New chat messages (→ other participant)
- Market price updates (→ all users)
- Sale logging (→ both buyer & farmer)
- Support messages (→ recipient)

**None of these are consumed or displayed anywhere in the frontend.** The `NotificationService` exists in `api.ts` but is **never imported or called** by any component. There is no notification bell, no badge, no polling, and no notification panel.

**Fix:** Add a notification bell to `Navbar.tsx` with badge count, polling or WebSocket-based updates, and a dropdown panel.

---

### 4. SupportChat WebSocket `group_add` bug — backend still has a critical bug
**File:** [consumers.py](file:///c:/Users/CyberFlex/Documents/Vishrawa%20Pvt%20Ltd/Task%2001/SupplyChain_Prototype/backend/chat/consumers.py#L158-L161)

```python
await self.channel_layer.group_add(
    self.room_group_name,
    self.room_group_name   # ← BUG: should be self.channel_name
)
```

The second argument to `group_add` should be `self.channel_name`, not `self.room_group_name`. This means the WebSocket connection **never actually joins the group**, so `group_send` will never deliver messages to connected clients. Support chat appears to work only because of the HTTP fallback (`AdminService.sendSupportMessage`) + optimistic UI update, but **real-time delivery is completely broken**.

> [!CAUTION]
> This is a **backend bug** that directly impacts frontend functionality. Support chat will appear to work (messages save to DB and show via optimistic update) but the other party will never receive real-time messages via WebSocket.

---

## 🟠 Significant Issues

### 5. `useChatSocket` doesn't handle WS close code `4003`
**File:** [useChatSocket.ts](file:///c:/Users/CyberFlex/Documents/Vishrawa%20Pvt%20Ltd/Task%2001/SupplyChain_Prototype/frontend/src/hooks/useChatSocket.ts#L49-L51)

The backend now sends close code `4003` when a user is not an approved participant. The frontend `onclose` handler just logs `"WebSocket Disconnected"` without distinguishing between normal closure and security rejections:

```typescript
socketRef.current.onclose = () => {
  console.log("🔌 WebSocket Disconnected");
};
```

**Fix:** Handle `event.code === 4003` to show a user-facing error like "Access denied to this chat".

---

### 6. Admin Dashboard support user search destroys the full user list
**File:** [AdminDashboard.tsx](file:///c:/Users/CyberFlex/Documents/Vishrawa%20Pvt%20Ltd/Task%2001/SupplyChain_Prototype/frontend/src/pages/AdminDashboard.tsx#L719-L731)

The search input directly **mutates `supportUsers` state** with the filtered result:

```typescript
onChange={(e) => {
  const term = e.target.value.toLowerCase();
  const filtered = supportUsers.filter(u => ...);
  setSupportUsers(filtered);  // ← overwrites full list permanently
}}
```

Once you type and then delete the search text, the full user list is **gone forever** until the tab is re-entered. This is a classic state-mutation bug.

**Fix:** Use a separate `supportSearchTerm` state and filter in render, keeping `supportUsers` as the source of truth.

---

### 7. Admin `handleBlockUser` doesn't correctly toggle block/unblock
**File:** [AdminDashboard.tsx](file:///c:/Users/CyberFlex/Documents/Vishrawa%20Pvt%20Ltd/Task%2001/SupplyChain_Prototype/frontend/src/pages/AdminDashboard.tsx#L107-L115)

The function always sends `'block'` action regardless of current state:

```typescript
const handleBlockUser = async (userId: number) => {
  try {
    await AdminService.performUserAction(userId, 'block'); // always 'block'
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, is_blocked: !u.is_blocked } : u));
```

The UI optimistically toggles `is_blocked`, but the API call always sends `'block'`. When clicking "Unblock" on a blocked user, it sends `'block'` again instead of `'unblock'`.

**Fix:** Send `user.is_blocked ? 'unblock' : 'block'` based on current state.

---

### 8. Sale type interface missing backend-enriched fields
**File:** [api.ts](file:///c:/Users/CyberFlex/Documents/Vishrawa%20Pvt%20Ltd/Task%2001/SupplyChain_Prototype/frontend/src/services/api.ts#L71-L79)

The `Sale` interface is:
```typescript
export interface Sale {
  id: number; listing: number; buyer: number; farmer: number;
  final_price: number; quantity_sold: number; sold_at: string;
}
```

But the backend `SaleSerializer` returns **additional computed/enriched fields**:
- `crop_name`, `buyer_name`, `farmer_name`, `district`, `location_detail`, `total_value`, `payment_status`

Both [FarmerDashboard.tsx](file:///c:/Users/CyberFlex/Documents/Vishrawa%20Pvt%20Ltd/Task%2001/SupplyChain_Prototype/frontend/src/pages/FarmerDashboard.tsx#L336-L347) and [BuyerDashboard.tsx](file:///c:/Users/CyberFlex/Documents/Vishrawa%20Pvt%20Ltd/Task%2001/SupplyChain_Prototype/frontend/src/pages/BuyerDashboard.tsx#L247-L251) access `sale.crop_name`, `sale.buyer_name`, `sale.farmer_name`, and `sale.total_value` — all of which are **not typed** in the `Sale` interface. This works at runtime but is a TypeScript type-safety gap.

**Fix:** Extend the `Sale` interface with the enriched fields.

---

### 9. Admin Sales tab is a static placeholder — doesn't use backend data
**File:** [AdminDashboard.tsx](file:///c:/Users/CyberFlex/Documents/Vishrawa%20Pvt%20Ltd/Task%2001/SupplyChain_Prototype/frontend/src/pages/AdminDashboard.tsx#L683-L710)

The "Sales" tab shows hardcoded `LKR 0` for Revenue and `0` for Pending:

```tsx
<div className="text-2xl font-bold text-blue-600">LKR 0</div>
<div className="text-xs text-gray-600">Revenue</div>
```

The backend has `AdminStatsView` at `GET /api/sales/admin/stats/` that returns `total_revenue`, `active_farmers`, `active_buyers`, and `completed_deals`. The frontend already calls `SalesService.getAdminStats()` in the data fetch but only uses `total_sales` from it — the rest is ignored.

**Fix:** Wire `fetchedStats.total_revenue` etc. into the Sales tab rendering.

---

### 10. `Listings.tsx` pagination passes `page` param not supported by `getListings`
**File:** [Listings.tsx](file:///c:/Users/CyberFlex/Documents/Vishrawa%20Pvt%20Ltd/Task%2001/SupplyChain_Prototype/frontend/src/pages/Listings.tsx#L48-L56)

```typescript
const additionalPages = await Promise.all(
  remainingPages.map(page => ListingService.getListings({ page }))
);
```

But `getListings` in `api.ts` only accepts `{ status?, district?, crop_name?, min_price?, max_price? }` — there is no `page` parameter in the type definition. TypeScript should catch this. If the backend does accept pagination, the frontend type needs updating; if not, this code is a no-op.

---

## 🟡 Minor Issues

### 11. `Chat.tsx` WebSocket message field mapping may silently fail
**File:** [Chat.tsx](file:///c:/Users/CyberFlex/Documents/Vishrawa%20Pvt%20Ltd/Task%2001/SupplyChain_Prototype/frontend/src/pages/Chat.tsx#L33-L39)

```typescript
const formattedMsg: Message = {
  id: incomingMsg.id,
  content: incomingMsg.message,     // Backend sends 'message'
  sender: incomingMsg.sender_id,    // Backend sends 'sender_id'
  timestamp: incomingMsg.timestamp,
};
```

This is correct mapping for the `ChatConsumer.chat_message` output, but the `Message` interface also requires `contact_request` and `is_read` — these are missing from the WebSocket payload. This causes TypeScript errors (if strict) or renders with undefined values.

### 12. Hardcoded `ws://localhost:8000` WebSocket URLs
**Files:** [useChatSocket.ts](file:///c:/Users/CyberFlex/Documents/Vishrawa%20Pvt%20Ltd/Task%2001/SupplyChain_Prototype/frontend/src/hooks/useChatSocket.ts#L27), [AdminDashboard.tsx](file:///c:/Users/CyberFlex/Documents/Vishrawa%20Pvt%20Ltd/Task%2001/SupplyChain_Prototype/frontend/src/pages/AdminDashboard.tsx#L262)

Both WebSocket URLs are hardcoded to `ws://localhost:8000/...`. The HTTP API base URL uses `import.meta.env.VITE_API_BASE_URL` but WebSockets don't follow the same pattern. This will break in any non-localhost deployment.

### 13. `ChatService.sendMessage` sends redundant `contact_request` field
**File:** [api.ts](file:///c:/Users/CyberFlex/Documents/Vishrawa%20Pvt%20Ltd/Task%2001/SupplyChain_Prototype/frontend/src/services/api.ts#L293)

```typescript
sendMessage: async (requestId: number, content: string): Promise<Message> => {
  const { data } = await apiClient.post(`/chat/requests/${requestId}/messages/`, 
    { content, contact_request: requestId });
```

The `contact_request` is already in the URL path and is set by `perform_create` in the backend view. Sending it in the body is redundant (harmless, but unnecessary noise).

### 14. Admin support WS sends message input value after HTTP post already cleared it
**File:** [AdminDashboard.tsx](file:///c:/Users/CyberFlex/Documents/Vishrawa%20Pvt%20Ltd/Task%2001/SupplyChain_Prototype/frontend/src/pages/AdminDashboard.tsx#L236-L243)

```typescript
setSupportMessageInput('');  // line 233 — clears input
// ...
if (supportSocket?.readyState === WebSocket.OPEN) {
  supportSocket.send(JSON.stringify({
    type: 'support_message',
    recipient_id: selectedSupportUser.id,
    content: supportMessageInput  // ← already empty string!
  }));
}
```

The message is sent via HTTP first, input is cleared, then the WebSocket send uses the now-empty `supportMessageInput`. The WS message will have empty content. This is currently masked by the `group_add` bug (#4) preventing WS delivery anyway.

---

## Summary Table

| # | Severity | Component | Issue |
|---|----------|-----------|-------|
| 1 | 🔴 Critical | BuyerDashboard | Wrong payload shape for `createContactRequest` |
| 2 | 🔴 Critical | api.ts / NotificationService | Response shape mismatch (envelope vs array) |
| 3 | 🔴 Critical | Navbar / All | No notification UI — backend generates them, frontend ignores |
| 4 | 🔴 Critical | consumers.py (backend) | `group_add` uses wrong channel name → WS delivery broken |
| 5 | 🟠 Significant | useChatSocket | No handling of WS close code 4003 (security rejection) |
| 6 | 🟠 Significant | AdminDashboard | Support user search permanently destroys state |
| 7 | 🟠 Significant | AdminDashboard | Block/unblock always sends 'block' action |
| 8 | 🟠 Significant | api.ts | `Sale` interface missing enriched fields used by dashboards |
| 9 | 🟠 Significant | AdminDashboard | Sales tab shows hardcoded zeros, ignores backend stats |
| 10 | 🟠 Significant | Listings.tsx / api.ts | `page` param not typed in `getListings` |
| 11 | 🟡 Minor | Chat.tsx | WS message mapping missing optional fields |
| 12 | 🟡 Minor | useChatSocket / AdminDashboard | Hardcoded WS URLs |
| 13 | 🟡 Minor | api.ts | Redundant `contact_request` in sendMessage body |
| 14 | 🟡 Minor | AdminDashboard | WS send uses already-cleared input variable |
