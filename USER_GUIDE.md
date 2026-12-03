# Broadcast Management user guide

Run `npm.cmd run dev` at the project root and open the address printed by Vite. A fresh browser profile and origin load 15 fictional programmes. The landing page switches between development workspaces. Use fictional employees and financial records for demonstrations.

## Admin

1. Choose **Admin**. Use the production totals, search, channel, programme type, and production status filters to narrow the matrix. Totals cover the full workspace.
2. Read the seven stage indicators across the row. Red with a white check means completed. A white bordered indicator means incomplete. Shooting shows the completed/planned count.
3. Open a programme row for Overview, Shooting Records, Production Workflow, Payments, and Activity History. The payment icon flags an open balance. The detail drawer shows the amount and transactions.
4. Use the notification bell to see the Admin inbox. Mark a notification as read or open its programme. Use Escape to close a drawer, and arrow keys to switch its tabs.

## Overall

1. Choose **Overall**. The dashboard links to programme creation, employee creation, payment recording, and shooting scheduling. The sidebar also opens each list and the notifications inbox.
2. In **Employees**, add a profile, select its role and channels, and save. The app generates a permanent code. Open a profile to see assignments. Edit the active checkbox to activate or deactivate a profile.
3. In **Programmes**, choose a channel and search by employee name or code for each assignment. Supply a shooting count and a local date and time for every shooting. Use **Edit** to update the programme. Open the programme name to review production history. After approval or distribution, the channel and production team are locked.
4. In **Shooting Schedules**, add shootings or reschedule eligible pending records. Completed records are retained. Scheduling changes that would invalidate production are blocked.
5. In **Payments**, open the ledger or record a transaction. The app rejects invalid amounts and overpayments. The agreed balance and the production status are independent.
6. In **Notifications**, open the related programme or its payment history and mark alerts as read. Resolved payment reminders remain available as historical records.

## Employee profiles

Choose **Employee** and select an active profile. Use the role filter or search by name or code. Open **My Programmes** or **My Tasks** to find current assigned work. The bell opens notifications for this profile. Activity History shows actions performed by the selected employee.

- **Producer.** Complete each shooting and record the actual time and optional notes. After editing completes, record preview. Approve the programme or request corrections with a reason. After approval, confirm telecast handover and social media handover separately.
- **Editor.** After all shootings complete, start or complete editing. Add an optional storage or file reference. A correction request opens the edit again. Resubmit it to send the producer a fresh preview notification.
- **Social media employee.** After social media handover, open the programme and confirm publication. Enter the actual time and optionally a platform, notes, or HTTP/HTTPS links. Publication can be confirmed while TV handover is pending.

Actual event times and action times are recorded separately. Inputs and displayed times use Sri Lanka time.

## Saving and switching tabs

A save is final when the form closes successfully. Cancel or Escape dismisses unsaved changes. If the app shows a storage error, verify the form remains open and try again once storage is available. When another tab has saved a newer version, close any open form and use **Reload workspace** before editing again. Prefer one editing tab per browser profile and origin.
