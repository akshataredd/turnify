# CycleMate - Technical Documentation

## Architecture Overview

### System Architecture
```
┌─────────────┐         ┌─────────────┐         ┌─────────────┐
│   Browser   │ ◄─────► │   React     │ ◄─────► │  Express    │
│   (Client)  │  HTTP   │   Frontend  │   API   │  Backend    │
└─────────────┘         └─────────────┘         └──────┬──────┘
                                                        │
                                                        ▼
                                                ┌─────────────┐
                                                │  MongoDB    │
                                                │  Database   │
                                                └─────────────┘
```

## Database Schema

### User Collection
```javascript
{
  _id: ObjectId,
  name: String,
  email: String (unique),
  password: String (hashed),
  groups: [ObjectId], // References to Group
  score: Number,
  completedTasks: Number,
  missedTasks: Number,
  createdAt: Date,
  updatedAt: Date
}
```

### Group Collection
```javascript
{
  _id: ObjectId,
  name: String,
  description: String,
  admin: ObjectId, // Reference to User
  members: [{
    user: ObjectId, // Reference to User
    joinedAt: Date,
    score: Number,
    completedTasks: Number,
    missedTasks: Number
  }],
  inviteCode: String (unique, 6 chars),
  createdAt: Date,
  updatedAt: Date
}
```

### Task Collection
```javascript
{
  _id: ObjectId,
  name: String,
  description: String,
  group: ObjectId, // Reference to Group
  frequency: String, // "daily", "every-2-days", "weekly", "custom"
  customDays: Number,
  rotationOrder: [ObjectId], // Array of User references
  currentAssigneeIndex: Number,
  isActive: Boolean,
  createdBy: ObjectId, // Reference to User
  createdAt: Date,
  updatedAt: Date
}
```

### Assignment Collection
```javascript
{
  _id: ObjectId,
  task: ObjectId, // Reference to Task
  group: ObjectId, // Reference to Group
  assignedTo: ObjectId, // Reference to User
  dueDate: Date,
  status: String, // "pending", "completed", "missed", "skipped"
  completedAt: Date,
  completedBy: ObjectId, // Reference to User
  notes: String,
  createdAt: Date,
  updatedAt: Date
}
```

## API Documentation

### Authentication Flow

1. **Registration**
   - User submits name, email, password
   - Password is hashed using bcryptjs
   - User document created in MongoDB
   - JWT token generated and returned

2. **Login**
   - User submits email, password
   - Password compared with hashed version
   - JWT token generated if valid
   - Token stored in localStorage

3. **Protected Routes**
   - Token sent in Authorization header
   - Middleware verifies token
   - User ID extracted from token
   - Request proceeds if valid

### Task Rotation Algorithm

```javascript
// When task is created
1. Set currentAssigneeIndex = 0
2. Get first user from rotationOrder
3. Calculate due date based on frequency
4. Create initial Assignment

// When task is completed
1. Update Assignment status to "completed"
2. Add +10 to assignee's score
3. Increment currentAssigneeIndex
4. If index >= rotationOrder.length, reset to 0
5. Get next assignee from rotationOrder
6. Calculate next due date
7. Create new Assignment

// When task is missed (background job)
1. Find all pending assignments where dueDate < now
2. For each missed assignment:
   - Update status to "missed"
   - Deduct -5 from assignee's score
   - Move to next person in rotation
   - Create new Assignment
```

### Background Job Logic

```javascript
// Runs every hour
setInterval(async () => {
  // 1. Find overdue assignments
  const missed = await Assignment.find({
    status: "pending",
    dueDate: { $lt: new Date() }
  });

  // 2. Process each missed assignment
  for (const assignment of missed) {
    // Mark as missed
    assignment.status = "missed";
    await assignment.save();

    // Update score
    await updateScore(assignment.assignedTo, -5);

    // Rotate to next person
    const task = await Task.findById(assignment.task);
    task.currentAssigneeIndex = 
      (task.currentAssigneeIndex + 1) % task.rotationOrder.length;
    await task.save();

    // Create next assignment
    const nextAssignee = task.rotationOrder[task.currentAssigneeIndex];
    const nextDueDate = calculateNextDueDate(task.frequency);
    
    await Assignment.create({
      task: task._id,
      group: assignment.group,
      assignedTo: nextAssignee,
      dueDate: nextDueDate
    });
  }
}, 60 * 60 * 1000); // Every hour
```

## Frontend Architecture

### Component Hierarchy
```
App
├── Auth (Public Route)
│   └── Login/Register Form
├── Dashboard (Private Route)
│   ├── Navbar
│   ├── My Pending Tasks
│   │   └── Task Cards
│   ├── My Groups
│   │   └── Group Cards
│   ├── CreateGroupModal
│   └── JoinGroupModal
└── GroupDetails (Private Route)
    ├── Group Header
    ├── Tabs (Tasks, History, Leaderboard)
    ├── Tasks Tab
    │   └── CreateTaskModal
    ├── Assignments History Tab
    │   └── History Table
    └── Leaderboard Tab
        └── Member Rankings
```

### State Management

#### AuthContext
```javascript
{
  user: {
    id, name, email, score,
    completedTasks, missedTasks, groups
  },
  loading: boolean,
  isAuthenticated: boolean,
  login: function,
  register: function,
  logout: function
}
```

#### Component State Examples
```javascript
// Dashboard
{
  groups: [],
  myAssignments: [],
  loading: boolean
}

// GroupDetails
{
  group: {...},
  tasks: [],
  assignments: [],
  leaderboard: [],
  activeTab: string
}
```

## Security Implementation

### Password Security
- Passwords hashed using bcryptjs with 10 salt rounds
- Never stored in plain text
- Compared using bcrypt.compare()

### JWT Authentication
```javascript
// Token structure
{
  userId: "user_id_here",
  iat: issued_at_timestamp,
  exp: expiration_timestamp
}

// Token validation
- Verify signature using JWT_SECRET
- Check expiration
- Extract user ID
- Attach user to request
```

### Authorization
- Group members only can view group data
- Only admin/creator can delete tasks
- Users can only complete their own assignments

## Error Handling

### Backend
```javascript
try {
  // Database operation
  const result = await Model.find();
  res.json(result);
} catch (error) {
  res.status(500).json({ 
    error: error.message 
  });
}
```

### Frontend
```javascript
try {
  // API call
  const response = await api.get('/endpoint');
  setData(response.data);
} catch (error) {
  alert(
    error.response?.data?.error || 
    'Something went wrong'
  );
}
```

## Performance Optimizations

### Backend
1. **Database Indexing**
   - Index on `assignment.task` and `dueDate`
   - Index on `assignment.assignedTo` and `status`
   - Unique index on `group.inviteCode`

2. **Query Optimization**
   - Use `.populate()` for related data
   - Limit results where appropriate
   - Use `.select()` to return only needed fields

3. **Caching Strategy**
   - JWT tokens stored client-side
   - No repeated authentication calls

### Frontend
1. **Code Splitting**
   - React Router lazy loading (can be added)
   - Component-level imports

2. **API Calls**
   - Parallel requests using Promise.all()
   - Single refresh after mutations

3. **Re-rendering**
   - Proper key props in lists
   - Controlled components
   - Context for global state

## Deployment Guide

### Backend Deployment (Heroku/Render)
```bash
# 1. Set environment variables
MONGO_URI=your_mongodb_uri
JWT_SECRET=your_secret
PORT=5000

# 2. Build command
npm install

# 3. Start command
npm start
```

### Frontend Deployment (Vercel/Netlify)
```bash
# 1. Build command
npm run build

# 2. Output directory
build/

# 3. Environment variable
REACT_APP_API_URL=your_backend_url
```

### Production Checklist
- [ ] Change JWT_SECRET to strong random string
- [ ] Enable MongoDB IP whitelist
- [ ] Add rate limiting
- [ ] Enable HTTPS
- [ ] Set secure CORS origins
- [ ] Add logging (Winston/Morgan)
- [ ] Set up error monitoring (Sentry)
- [ ] Add API documentation (Swagger)

## Testing Strategy

### Backend Testing
```javascript
// Unit tests for models
- User creation and password hashing
- Group invite code generation
- Task rotation logic

// Integration tests for routes
- Authentication flow
- Group creation and joining
- Task assignment and completion

// Tools: Jest, Supertest
```

### Frontend Testing
```javascript
// Component tests
- Auth form validation
- Task completion flow
- Modal interactions

// Tools: React Testing Library, Jest
```

## Common Issues & Solutions

### Issue: Token Expired
**Solution**: Implement token refresh logic or increase expiration time

### Issue: Rotation Gets Stuck
**Solution**: Check currentAssigneeIndex bounds and rotation array

### Issue: Background Job Not Running
**Solution**: Verify server is running continuously (not serverless)

### Issue: CORS Errors
**Solution**: Add frontend origin to CORS configuration

## Monitoring & Maintenance

### Metrics to Track
- User registration rate
- Active groups count
- Task completion rate
- Missed task percentage
- API response times
- Error rates

### Database Maintenance
- Regular backups
- Index monitoring
- Query performance analysis
- Clean up old assignments (optional)

## Scaling Considerations

### Horizontal Scaling
- Stateless API design enables load balancing
- JWT tokens allow distributed authentication
- Background jobs need coordination (use Redis/BullMQ)

### Vertical Scaling
- Optimize database queries
- Add caching layer (Redis)
- Use CDN for static assets

### Database Scaling
- MongoDB Atlas auto-scaling
- Read replicas for heavy read operations
- Sharding for very large datasets

---

## Code Quality Standards

### Naming Conventions
- Variables: camelCase
- Components: PascalCase
- Files: PascalCase for components, camelCase for utilities
- Constants: UPPER_SNAKE_CASE

### Code Organization
- Models: Database schemas only
- Routes: Request handling and validation
- Middleware: Reusable request processors
- Utils: Helper functions

### Git Workflow
```
main (production)
  └── develop (staging)
       └── feature/task-name (development)
```

---

This documentation should be updated as the project evolves.
