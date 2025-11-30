# 🔄 CycleMate - Smart Routine Rotation & Accountability App

A full-stack MERN application that helps groups (roommates, families, teams) fairly distribute and track routine responsibilities through automatic task rotation and performance tracking.

## 🎯 Problem It Solves

In shared living or working environments, routine tasks like cleaning, cooking, or grocery shopping often face these issues:
- ❌ Tasks get ignored
- ❌ One person ends up doing everything
- ❌ Disputes and arguments occur
- ❌ No accountability or fairness

CycleMate solves these problems by automating task distribution and tracking completion.

## ✨ Key Features

### 👥 Group Management
- Create and join groups using invite codes
- Multiple members can collaborate
- Admin controls for group management

### 📋 Smart Task Rotation
- Create repeating tasks with custom frequencies (daily, weekly, custom)
- Automatic rotation among group members
- Fair distribution ensures everyone participates

### ✅ Task Tracking
- View pending assignments with due dates
- Mark tasks as completed
- Automatic score updates (+10 for completion, -5 for missing)

### 📊 Performance Dashboard
- Real-time leaderboard showing member rankings
- Track completed and missed tasks
- Individual and group statistics

### 🏆 Accountability System
- Automatic detection of missed tasks
- Score-based performance tracking
- Assignment history for transparency

### ⚡ Background Jobs
- Hourly checks for missed assignments
- Automatic rotation to next member
- Score adjustments for missed tasks

## 🛠️ Tech Stack

### Backend
- **Node.js** with Express.js
- **MongoDB** with Mongoose ODM
- **JWT** authentication
- **bcryptjs** for password hashing
- **CORS** for cross-origin requests

### Frontend
- **React** 19.2.0
- **React Router** for navigation
- **Axios** for API calls
- **Context API** for state management
- **CSS3** for modern, responsive styling

## 📁 Project Structure

```
cyclemate/
├── server/
│   ├── models/
│   │   ├── User.js          # User schema with authentication
│   │   ├── Group.js         # Group schema with members
│   │   ├── Task.js          # Task schema with rotation logic
│   │   └── Assignment.js    # Assignment tracking schema
│   ├── routes/
│   │   ├── auth.js          # Authentication routes
│   │   ├── groups.js        # Group management routes
│   │   └── tasks.js         # Task and assignment routes
│   ├── middleware/
│   │   └── auth.js          # JWT authentication middleware
│   ├── utils/
│   │   └── helpers.js       # Helper functions
│   ├── server.js            # Main server file
│   ├── .env                 # Environment variables
│   └── package.json
│
└── client/
    ├── src/
    │   ├── components/
    │   │   ├── Auth.js          # Login/Register component
    │   │   ├── Auth.css
    │   │   ├── Dashboard.js     # Main dashboard
    │   │   ├── Dashboard.css
    │   │   ├── GroupDetails.js  # Group details view
    │   │   └── GroupDetails.css
    │   ├── App.js              # Main app with routing
    │   ├── App.css
    │   ├── AuthContext.js      # Authentication context
    │   ├── api.js              # API service layer
    │   ├── index.js
    │   └── index.css
    └── package.json
```

## 🚀 Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- MongoDB Atlas account or local MongoDB
- npm or yarn

### Backend Setup

1. Navigate to server directory:
```bash
cd server
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file:
```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key_here
```

4. Start the server:
```bash
npm run dev
```

Server will run on `http://localhost:5000`

### Frontend Setup

1. Navigate to client directory:
```bash
cd client
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm start
```

Frontend will run on `http://localhost:3000` (or another port if 3000 is busy)

## 📖 Usage Guide

### 1. Register/Login
- Create a new account or login with existing credentials
- Authentication uses JWT tokens stored in localStorage

### 2. Create or Join a Group
- **Create Group**: Set up a new group with name and description
- **Join Group**: Use a 6-character invite code to join existing groups

### 3. Add Tasks
- Go to group details
- Click "Add Task"
- Configure:
  - Task name and description
  - Frequency (daily, weekly, custom)
  - Select members for rotation

### 4. Complete Tasks
- View your pending tasks on the dashboard
- Click "Mark Complete" when done
- Score automatically updates (+10 points)

### 5. Track Performance
- View leaderboard in group details
- Check assignment history
- Monitor completed vs missed tasks

## 🔑 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user profile

### Groups
- `POST /api/groups` - Create new group
- `GET /api/groups` - Get all user's groups
- `GET /api/groups/:id` - Get specific group
- `POST /api/groups/join` - Join group with invite code
- `GET /api/groups/:id/leaderboard` - Get group leaderboard

### Tasks
- `POST /api/tasks` - Create new task
- `GET /api/tasks/group/:groupId` - Get group tasks
- `GET /api/tasks/my-assignments` - Get user's pending assignments
- `GET /api/tasks/assignments/group/:groupId` - Get group assignment history
- `PUT /api/tasks/assignments/:id/complete` - Mark assignment complete
- `DELETE /api/tasks/:id` - Delete task (admin/creator only)

## 🎨 Features Breakdown

### Task Rotation Logic
1. Task created with rotation order
2. First member gets assignment with due date
3. On completion: Score +10, next member assigned
4. On miss: Score -5, next member assigned
5. Cycle continues indefinitely

### Scoring System
- ✅ Complete task: **+10 points**
- ❌ Miss task: **-5 points**
- 📊 Leaderboard ranks members by total score

### Background Processing
- Runs every hour
- Checks for overdue assignments
- Auto-marks as missed
- Creates next assignment
- Updates scores

## 🌟 Why This Project Stands Out

### Resume-Ready Features
- ✅ Full MERN stack implementation
- ✅ JWT authentication & authorization
- ✅ RESTful API design
- ✅ Complex business logic (rotation algorithm)
- ✅ Background job processing
- ✅ Role-based access control
- ✅ Real-time data updates
- ✅ Responsive UI design
- ✅ Production-ready code structure

### Real-World Application
- Solves genuine problems
- Practical use cases
- Scalable architecture
- Clean code practices

## 🔒 Security Features

- Password hashing with bcryptjs
- JWT token-based authentication
- Protected API routes
- Input validation
- CORS configuration

## 🎯 Future Enhancements

- 📱 Mobile app (React Native)
- 🔔 Push notifications
- 📧 Email reminders
- 📊 Advanced analytics
- 🏅 Achievement badges
- 💬 In-app messaging
- 📅 Calendar integration
- 🌐 Multi-language support

## 🤝 Contributing

Contributions are welcome! Feel free to:
- Report bugs
- Suggest features
- Submit pull requests

## 📝 License

This project is open source and available under the MIT License.

## 👨‍💻 Author

Built with ❤️ as a portfolio project demonstrating full-stack development skills.

## 🙏 Acknowledgments

- MongoDB for database
- React team for amazing frontend framework
- Express.js for backend simplicity
- All open-source contributors

---

**CycleMate** - Because responsibilities should rotate fairly, making everyone accountable! 🔄
