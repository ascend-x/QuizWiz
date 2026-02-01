# QuizWiz - Local LAN Quiz Platform

A real-time multiplayer quiz game designed to run on a local network without internet access. Perfect for classrooms, events, or parties.

## 🚀 Features

- **Offline Capable**: Runs entirely on your local Wi-Fi.
- **Real-Time Gameplay**: Instant feedback using WebSockets.
- **Roles**:
  - **Host**: Controls the game, displays questions, timer, and leaderboard.
  - **Players**: Join via mobile/laptop, choose avatars, and answer questions.
- **Rich UI**: Animated backgrounds, podiums, confetti, and sound effects.
- **Security**: Host session is protected by a server-generated PIN.
- **Persistence**: Host can refresh the page without losing game state.

## 🛠️ Prerequisites

- **Node.js** (v16 or higher) installed on your machine.
- A functional **Wi-Fi network** (Host and players must be on the same network).

## 📥 Installation

1. **Clone/Download** this repository.
2. Open a terminal in the project folder.
3. Install dependencies:

   ```bash
   npm install
   cd client && npm install && cd ..
   ```

## 🏁 How to Run

### 1. Start the Server
Run the startup script (Linux/Mac) or use Node directly:

```bash
# Option 1: Using the script
./start.sh

# Option 2: Manual start
node server/index.js
```

### 2. Get Admin Password
Upon starting, the terminal will display a random **4-digit PIN** (e.g., `8392`).
> **Keep this terminal open!** You need this PIN to creates a game.

### 3. Start the Game (Host)
- Open the **Local URL** shown in the terminal (e.g., `http://192.168.1.5:3000`).
- Click **"Host a Game"**.
- Enter the **Admin PIN** from step 2.
- A large **Game PIN** will appear on screen.

### 4. Join the Game (Players)
- Players open the same URL (`http://192.168.1.5:3000`) on their phones.
- Enter the **Game PIN**, a **Nickname**, and pick an **Avatar**.
- Wait in the lobby.

### 5. Play!
- **Host** clicks "Start Game".
- Questions appear on the Host screen. Players answer on their devices.
- **Flow**: Question -> Timer End -> Answer Reveal -> Leaderboard -> Next Question.

## 🔧 Troubleshooting

- **Firewall**: If players cannot connect, ensure your computer's firewall allows traffic on port `3000`.
- **Wrong Network**: Ensure everyone is connected to the exact same Wi-Fi SSID.
- **Mobile Data**: Players should turn off mobile data to ensure they use Wi-Fi.

## 📂 Project Structure

- `server/`: Node.js Express + Socket.IO server.
- `client/`: React + Tailwind CSS + Framer Motion frontend.
- `server/public/`: Contains the built frontend files.

---

