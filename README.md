# ElectiShield 🛡️

### Next-Generation Secure Online Election Management System

ElectiShield is a full-stack, secure, role-based online election management system built using **React + Vite + Tailwind CSS + Supabase**. The platform enables administrators, election creators, and voters to conduct secure, anonymous, and real-time auditable ballots with advanced lock triggers and double-vote protection.

---

## 🚀 Key Features

* **True Voter Anonymity:** Employs database-level isolation of votes. By utilizing PostgreSQL Stored Procedures, votes are recorded anonymously with no relational link back to the voter profile or secret key.
* **Role-Based dashboards:** Distinct consoles tailored specifically for:
  * **System Admins:** Review pending election creator applications and inspect public audit trails.
  * **Election Creators:** Build interactive ballots, register candidates (with presets/bios), and manually lock ballots.
  * **Voters:** Register for active ballots, manage unique cryptographic voter IDs, and cast secret votes.
* **Auto-Lock Quota Thresholds:** Prevents race conditions by automatically closing registrations once the candidate voter quota is met.
* **Mathematical CAPTCHA Verification:** Custom built-in security challenges to block automated bot submissions.
* **Live Results & Charts:** Renders beautiful real-time donut and bar graphs of ballot ratios using **Recharts**.
* **Dual Execution Modes:** Operates in a **High-Fidelity Simulated Mode** if environment variables are missing, enabling immediate interactive testing out-of-the-box.
* **Dark Mode & Responsive UI:** Sleek glassmorphism look with smooth theme toggles.

---

## 🛠️ Tech Stack

* **Frontend:** React (Vite), Tailwind CSS, React Router, Recharts, Lucide Icons, Context API
* **Backend Database:** Supabase (PostgreSQL with RLS policies, custom Triggers, and Stored Procedures)

---

## 📂 Core Directory Structure

```text
c:\Users\ahmad\OneDrive\Desktop\awt as 4\
├── .env.example            # Environment blueprint
├── .env                    # Active local environment keys
├── supabase-schema.sql     # Database setup queries (Replicate in Supabase SQL editor)
├── tailwind.config.js      # CSS Theme properties
├── src/
│   ├── main.jsx            # Mounting file
│   ├── App.jsx             # Routers & Context bindings
│   ├── index.css           # Tailwind custom glassmorphic styling
│   ├── supabase/
│   │   └── client.js       # Client connection module
│   ├── context/
│   │   ├── AuthContext.jsx # Session control & fallback mode
│   │   └── ThemeContext.jsx# Light/dark mode manager
│   ├── components/
│   │   ├── Captcha.jsx     # Math safety verification
│   │   ├── CountdownTimer.jsx # Live counting clocks
│   │   ├── ResultsChart.jsx   # Recharts charts container
│   │   ├── GlassCard.jsx      # Glassmorphic layout wrapper
│   │   ├── ProtectedRoute.jsx # Role-based route gatekeeper
│   │   └── ThemeToggle.jsx    # Smooth mode toggle button
│   └── pages/
│       ├── Home.jsx           # Landing interface
│       ├── Login.jsx          # Login gate with CAPTCHA
│       ├── Register.jsx       # Custom user registration
│       ├── AdminDashboard.jsx # Admin console
│       ├── CreatorDashboard.jsx # Election creator console
│       └── VoterDashboard.jsx   # Voter console
```

---

## ⚙️ Local Installation & Development

### 1. Clone or Extract the Project
Open your terminal in the workspace directory and install dependencies:
```bash
npm install
```

### 2. Connect Your Database (Supabase Setup)
1. Head over to [Supabase](https://supabase.com/) and create a free project.
2. In the **SQL Editor** tab of your Supabase Dashboard, create a new query.
3. Open [supabase-schema.sql](file:///c:/Users/ahmad/OneDrive/Desktop/awt%20as%204/supabase-schema.sql), copy the entire SQL script, paste it into the editor, and click **Run**. This replicates all tables, triggers, RLS rules, and voting procedures.
4. Go to **Settings -> API** and copy your **Project URL** and **Anon API Key**.
5. Create a `.env` file in the root directory (based on `.env.example`) and fill in the values:
```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-actual-anon-key
```

### 3. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 🔒 Security Architecture Details

1. **Row Level Security (RLS):** Policies are enforced at the database layer. Voters can never inspect or alter another user's credentials or votes.
2. **Anonymous Voting RPC:**
   ```sql
   select public.cast_anonymous_vote(
     'election-uuid-here',
     'candidate-uuid-here',
     'secret-voter-id-here'
   );
   ```
   This PGSQL stored procedure acts as a secure atomic transaction:
   - Validates the Secret Voter ID.
   - Marks their registration as `has_voted = true`.
   - Inserts the ballot in the isolated `votes` table.
   - Discards the reference link in the final ballot, ensuring **100% cryptographic anonymity**.

---

## 📦 Production Build & Deployment

### Vercel Deployment (One-Click Setup)
1. Push your repository to **GitHub**.
2. Go to [Vercel](https://vercel.com/) and select **Add New -> Project**.
3. Select your ElectiShield repository.
4. Under **Environment Variables**, add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Click **Deploy**. Vercel will build and host your production React bundle on an HTTPS-secured subdomain!

### GitHub Pages Deployment
Run the production build tool locally:
```bash
npm run build
```
Verify the optimized production build in `/dist` without compiling errors.
