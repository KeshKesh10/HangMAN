# **Hangman Game**

This project is a React-based Hangman game with a simple backend API for tracking **player names**, **wins**, **losses**, and **winning percentage**.

---

## **Features**

- **Player login** using a name
- Checks for an existing player with a **GET** request
- Creates a new player with a **POST** request if they are not found
- Updates player stats with a **PUT** request when the game ends
- Shows the current player's:
  - **Name**
  - **Wins**
  - **Losses**
  - **Win percentage**
- Uses **fetch** and **async/await** on the frontend
- Includes **unit tests** for both the API and UI
- Supports **DynamoDB Local** with Docker Compose

---

## **Project Structure**

### **Frontend**
- `src/App.jsx` - Main game logic and player state
- `src/api/playerApi.js` - API requests using `fetch`
- `src/components/StartScreen.jsx` - Login and start screen
- `src/components/PlayerStats.jsx` - Shows player info and stats
- `src/components/EndScreen.jsx` - Result screen after win/loss

### **Backend**
- `server/app.js` - Express API routes
- `server/playerStore.js` - Player data logic using memory or DynamoDB
- `server/index.js` - Starts the server

---

## **API Endpoints**

| **Method** | **Endpoint** | **Purpose** |
| --- | --- | --- |
| `GET` | `/api/health` | Check if the API is running |
| `GET` | `/api/players/:name` | Find an existing player |
| `POST` | `/api/players` | Create a new player |
| `PUT` | `/api/players/:name` | Update wins and losses |

---

## **How to Run Locally**

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Start the frontend and backend**
   ```bash
   npm run dev
   ```

3. Open the app in your browser:
   ```
   http://localhost:5173
   ```

> The frontend sends `/api` requests to the backend running on `http://localhost:3001`.

---

## **Run with Docker Compose**

This project also supports **DynamoDB Local**.

```bash
docker compose up --build
```

Then open:
```bash
http://localhost:3001
```

This will start:
- the Hangman app
- the Express API
- DynamoDB Local on port `8000`

---

## **Environment Variables**

You can copy `.env.example` to `.env` if needed.

Example values:

```env
PORT=3001
AWS_REGION=us-east-1
DYNAMO_TABLE_NAME=HangmanPlayers
DYNAMO_ENDPOINT=http://localhost:8000
AUTO_CREATE_TABLE=true
```

---

## **Testing**

Run the tests with:

```bash
npm test
```

Run linting with:

```bash
npm run lint
```

### **Test Coverage Includes**
- API test for creating and fetching a player
- API test for updating wins and losses
- UI test for logging in an existing player
- UI test for updating stats after a win

---

## **Postman API Testing Examples**

You can test the API in **Postman** before connecting it to the frontend.

### **Find a player**
```http
GET http://localhost:3001/api/players/Alex
```

### **Create a player**
```http
POST http://localhost:3001/api/players
Content-Type: application/json

{
  "name": "Alex"
}
```

### **Update a player**
```http
PUT http://localhost:3001/api/players/Alex
Content-Type: application/json

{
  "wins": 3,
  "losses": 1
}
```

---

## **Game Rules**

- The game chooses a random word
- The player has **5 lives**
- Each wrong guess removes a life
- The player wins by guessing all letters in the word
- The player loses if all lives are used

---

## **Summary**

This update adds a full **player tracking system** to the Hangman game using:
- **React state** on the frontend
- **Express API routes** on the backend
- **DynamoDB / DynamoDBDocumentClient** for storage
- **Vitest** for unit testing