# 🏏 Cricket Scorer

A modern, responsive cricket scoring application designed to manage cricket matches, track live scores, maintain player statistics, and access complete match scorecards and history.

## ✨ Features

### Match Management
- Create and manage cricket matches.
- Add teams, players, and captains.
- Customize the number of overs and players.
- Configure match details and fixture information.
- Perform a coin toss or manually select the toss result.
- Choose batting and bowling teams.

### Live Scoring
- Ball-by-ball cricket score tracking.
- Record runs, boundaries, and extras.
- Track wickets and dismissal types.
- Manage striker, non-striker, and bowler selection.
- Automatic over completion and bowler selection.
- Undo and redo scoring actions.
- Support for innings breaks and Super Overs.
- Track current run rate and required run rate.

### Scorecards and Match History
- Detailed batting and bowling scorecards.
- Track individual player performances.
- Display match results and summaries.
- Save and access completed matches.
- View previous match scorecards.
- Manage active and completed matches.

### User Profiles and Statistics
- Create and manage player profiles.
- Maintain individual career statistics.
- Track runs, wickets, boundaries, and catches.
- View player performance records.
- Support match scorer permissions and transfers.
- Share matches using match codes.

### Additional Features
- Light and dark themes.
- Responsive mobile-friendly interface.
- Progressive Web App (PWA) support.
- Local data persistence.
- IndexedDB and browser storage support.
- Firebase and Firestore integration.
- Background data synchronization.

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| React 19 | Frontend development |
| TypeScript | Type-safe application logic |
| Vite | Development and build tooling |
| Tailwind CSS | Styling and responsive design |
| Node.js | Backend runtime |
| Express.js | Backend API |
| Firebase Authentication | User authentication |
| Cloud Firestore | Cloud data storage |
| IndexedDB | Local database storage |
| LocalStorage | Browser-side persistence |
| Lucide React | Icons |
| Motion | UI animations |

## 📁 Project Structure

```text
cricket-scorer/
│
├── public/
│   ├── assets/
│   ├── icon.svg
│   └── manifest.json
│
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── auth/
│   │   ├── common/
│   │   ├── create-match/
│   │   ├── history/
│   │   ├── home/
│   │   ├── innings-setup/
│   │   ├── profile/
│   │   ├── scorecard/
│   │   ├── scoring/
│   │   ├── settings/
│   │   └── toss/
│   │
│   ├── context/
│   ├── engine/
│   ├── hooks/
│   ├── services/
│   ├── storage/
│   ├── types/
│   ├── App.tsx
│   └── main.tsx
│
├── data/
├── server.ts
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## 🚀 Getting Started

### Prerequisites

- Node.js
- npm

### Installation

1. Clone the repository:

```bash
git clone YOUR_REPOSITORY_URL
```

2. Navigate to the project directory:

```bash
cd cricket-scorer
```

3. Install dependencies:

```bash
npm install
```

4. Start the development server:

```bash
npm run dev
```

5. Open the local URL displayed in your terminal.

### Build for Production

```bash
npm run build
```

### Run Production Build

```bash
npm start
```

### TypeScript Check

```bash
npm run lint
```

## 💾 Data Storage

The application uses multiple storage mechanisms:

- **IndexedDB:** Stores active and completed match data locally.
- **LocalStorage:** Maintains application settings and local user state.
- **Firebase Firestore:** Supports cloud-based user and match data storage.
- **Backend JSON Storage:** The Express backend maintains application data through JSON files.

## 📱 Application Design

The application is designed with a responsive interface to provide a convenient scoring experience on desktop and mobile devices.

## 🔮 Future Improvements

- Enhanced match analytics and visual statistics.
- Improved player performance comparisons.
- Advanced tournament management.
- More detailed match reports.
- Additional customization options.

## 👨‍💻 Author

**Ganesh Pal**

B.Tech – Computer Science and Engineering

K.R. Mangalam University

---

**Cricket Scorer – Making cricket match scoring simple, organized, and accessible.**
