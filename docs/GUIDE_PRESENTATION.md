# Pack Leader — Project Guide Presentation & Demonstration Script

This document serves as your complete presentation guide and demonstration script when presenting **Pack Leader** to your project guide, faculty advisor, or evaluation committee.

---

## 🎯 1. Executive Summary & Problem Statement

### **What is Pack Leader?**
Pack Leader is a real-time group expedition, convoy radar, and safety platform designed for motorcycle touring, road trips, and hiking convoys.

### **The 4 Core Engineering Problems Solved:**
1. **Convoy Separation Hazard:** When group members get split by traffic lights, obstacles, or fuel stops, convoys stretch dangerously without visibility.
   - *Solution:* **SmartPath Pack Radar** computing sub-second spatial formation spread and leader-to-sweeper distance.
2. **In-Transit Communication Bottleneck:** Physical phone calls/texts are hazardous with riding gear or while navigating.
   - *Solution:* **1-Tap Convoy Quick Alerts** broadcasting tactical alerts (*Low Fuel*, *Road Obstacle*, *Pull Over*, *Regroup*) directly to all devices.
3. **Emergency Distress Delays:** In remote backcountry or highways, notifying the pack of a crash takes critical minutes.
   - *Solution:* **Fail-Safe SOS Distress Beacon** with a 5-second cancelable countdown to prevent false alarms, followed by instant GPS broadcasting.
4. **Quadratic ($O(N^2)$) Group Expense Web:** Group travel costs create chaotic multi-party debts that are hard to reconcile.
   - *Solution:* **Greedy Debt Simplification Algorithm** that mathematically reduces pairwise debts to the minimum possible transactions.

---

## 🚀 2. Live Demo Script (Step-by-Step for Your Guide)

### **Step 1: Open the Application**
Open your browser to:
👉 **[http://localhost:5173](http://localhost:5173)**

*Point out:* The app automatically detects that no token is present and presents the **Sign In / Sign Up** screen with a dedicated **"Guide Presentation Demo Mode"** box.

### **Step 2: 1-Click Login as Pack Leader**
1. Click the **`Alex (Leader)`** 1-click button (or login with `maverick@packleader.app` / `password123`).
2. *Show to Guide:* The **Dashboard** loads with an animated heartbeat banner:
   - **Current Expedition in Progress:** *"Pacific Coast Highway & Big Sur Convoy"*
   - 4 Active Riders, Start/Destination, and quick-action navigation cards.
3. Click the top-right **`[🎓 Guide Review]`** button in the navbar.
   - Show the guide the built-in Academic Overview summarizing Problem Statement, System Architecture, and Algorithms.

### **Step 3: Live Radar & Convoy Map Telemetry**
1. Click the **"Live Map & Radar"** tab in the navigation bar.
2. *Show to Guide:*
   - Full-screen interactive **Dark Matter CartoDB GIS Map** showing the scenic Pacific Coast Highway route from SF Twin Peaks to Big Sur.
   - **4 Convoy Members** plotted on the map with specialized role icons:
     - 👑 **Alex Vance** (Pack Leader)
     - 🛡️ **Elena Rostova** (Sweeper — rear safety guard)
     - 🧭 **Marcus Chen** (Navigator — waypoint guide)
     - 👤 **Sarah Miller** (Member)
   - The side **Pack Radar Panel**:
     - **Formation Status:** *Tight Convoy*
     - **Pack Spread:** *125m*
     - Live speeds (~55 km/h) and battery levels.
3. Click **"▶ Simulate Convoy Drive"**:
   - Watch the live telemetry update every 2 seconds as all 4 riders travel in formation down Highway 1!
   - Click the crosshair icon (`⌖`) next to any rider to snap the camera directly to them.

### **Step 4: Pack Ledger & Debt Simplification Algorithm**
1. Click the **"Pack Ledger"** tab.
2. *Show to Guide:*
   - **Total Expedition Cost:** `$405.00`
   - **Category Breakdown Cards:** Fuel ($94.50), Food ($86.20), Campsite ($140.00), Tolls ($36.00), Gear ($48.30).
   - **Optimal Debt Settlements Card:**
     - Point out the algorithm result: Rather than 6 individual payments between 4 people, it has been mathematically minimized to **3 net transactions**:
       - *Elena pays $15.05 to Alex*
       - *Sarah pays $14.20 to Alex*
       - *Sarah pays $38.75 to Marcus*
   - Net balances cancel out to exactly zero.
3. Click **"Add Expense"** to show how easy it is to log an expense with multi-member split checkboxes.

### **Step 5: Safety Hub & Emergency SOS Beacon**
1. Click **"Safety Hub"** or click the red **`🚨 SOS BEACON`** in the top navbar.
2. *Show to Guide:*
   - Click **"ACTIVATE SOS BEACON"**.
   - Notice the **5-second cancelable countdown** with pulsing red warning: this prevents accidental false positives while riding.
   - Once broadcasted, the emergency distress signal and GPS coordinates are broadcast over WebSockets to the entire convoy.
3. Click the **`⚡ Alert`** button in the navbar:
   - Click **"Low Fuel"** or **"Obstacle Ahead"** to show instant 1-tap convoy broadcasting.

---

## 🏗️ 3. System Architecture & Tech Stack

```
┌─────────────────────────────────────────────────────────────┐
│                       BROWSER CLIENT                         │
│  React 19 • Vite • Leaflet Dark Matter GIS • Lucide React   │
│  State: AuthContext • LocalStorage JWT • HTML5 Geolocation  │
└──────────────────────────────┬──────────────────────────────┘
                               │  Reverse Proxy (/api, /socket.io)
┌──────────────────────────────▼──────────────────────────────┐
│                    NODE.JS / EXPRESS API                    │
│  TypeScript • REST Endpoints • JWT Auth • Helmet • Winston   │
└──────────────┬──────────────────────────────┬───────────────┘
               │                              │
┌──────────────▼──────────────┐┌──────────────▼───────────────┐
│     MONGODB (Port 27017)    ││   SOCKET.IO DUPLEX ENGINE     │
│  Users • Trips • Expenses   ││  Trip Room Namespaces        │
│  SosAlerts • Schemas        ││  Telemetry Streaming         │
└─────────────────────────────┘└──────────────────────────────┘
```

---

## 💡 4. Expected Guide / Examiner Questions & Answers

**Q1: How does the real-time tracking work without draining device battery?**
> **Answer:** Location updates use an adaptive thresholding approach. GPS packets are throttled based on distance moved (5m minimum threshold) and a periodic keep-alive interval (4s). Over WebSockets, we use lightweight binary JSON snapshots (~120 bytes) containing only coordinate, heading, and velocity delta.

**Q2: How does the debt settlement algorithm work?**
> **Answer:** We use a Greedy Net Balance Matching algorithm. First, each rider's net balance is computed ($TotalPaid - TotalOwed$). Riders are partitioned into Debtors ($Net < 0$) and Creditors ($Net > 0$). In each step, the largest debtor is paired with the largest creditor to settle $\min(|Debtor|, Creditor)$, reducing the problem size by at least 1 rider per transaction. This guarantees at most $N-1$ transactions, strictly minimizing group friction.

**Q3: How are roles (Leader, Sweeper, Navigator) enforced?**
> **Answer:** In `Trip.ts`, each member has an assigned `UserRole`. The Leader has administrative rights to start/finish trips, edit routes, and assign roles. The Sweeper has priority telemetry display for convoy rear guard. The Navigator can update waypoints.

---

## 🔑 Quick Credentials Reference

| Role | Email | Password |
|---|---|---|
| **Pack Leader** | `maverick@packleader.app` | `password123` |
| **Convoy Sweeper** | `valkyrie@packleader.app` | `password123` |
| **Navigator** | `ghost@packleader.app` | `password123` |
| **Convoy Scout** | `spark@packleader.app` | `password123` |
| **Active Trip Code** | `PAC101` | — |
