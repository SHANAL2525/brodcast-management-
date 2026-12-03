# Known limitations

- This MVP is for stakeholder demonstrations and internal acceptance testing with fictional data. Role switching is temporary development access. Browser routes and client-side rules do not authenticate users or provide server-side authorization.
- Programmes and notifications persist in LocalStorage for the current browser profile and origin. Different profiles, ports, and devices have separate workspaces. Browser storage can be cleared or exhausted.
- A tab detects a changed saved snapshot and blocks stale writes. Affected tabs require reload. LocalStorage does not provide an atomic compare-and-write transaction, so edits initiated simultaneously in different tabs can still race. Use one editing tab.
- Notifications and payment reminders run in the browser. Admin and Overall check reminders while open. No notifications are sent when the app is closed or delivered to separate devices.
- Social publishing is manual confirmation. The app stores links and file references. It has no publishing API or video storage.
- Production corrections are available before final approval. Reopening approved work, financial refunds, and transaction deletion have no workflow in this MVP.
- The current release has no deployed service, backup tooling, or automated recovery. A corrupt or unsupported snapshot is preserved and editing is blocked.
- Browser verification used headless Chrome. Cross-browser, real-device, assistive-technology, multi-device, and simultaneous-write stress coverage remain future verification.
