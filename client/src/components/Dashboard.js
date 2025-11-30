import React, { useState, useEffect } from "react";
import { useAuth } from "../AuthContext";
import { useNotifications } from "../NotificationContext";
import { useNavigate } from "react-router-dom";
import { groupsAPI, tasksAPI } from "../api";
import "./Dashboard.css";

const Dashboard = () => {
  const { user, logout } = useAuth();
  const { showSuccess, showError, showWarning } = useNotifications();
  const navigate = useNavigate();
  const [groups, setGroups] = useState([]);
  const [myAssignments, setMyAssignments] = useState([]);
  const [allAssignments, setAllAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [showJoinGroup, setShowJoinGroup] = useState(false);
  const [showReminders, setShowReminders] = useState(false);

  const checkDueTasks = () => {
    if (myAssignments.length === 0) return;

    const now = new Date();
    myAssignments.forEach(assignment => {
      const dueDate = new Date(assignment.dueDate);
      const hoursUntilDue = (dueDate - now) / (1000 * 60 * 60);

      // Remind if task is due within 24 hours
      if (hoursUntilDue > 0 && hoursUntilDue <= 24) {
        const hoursLeft = Math.floor(hoursUntilDue);
        showWarning(`⏰ Task "${assignment.task?.name}" is due in ${hoursLeft} hour${hoursLeft !== 1 ? 's' : ''}!`);
      }
      
      // Alert if overdue
      if (hoursUntilDue < 0) {
        showError(`❗ Task "${assignment.task?.name}" is overdue!`);
      }
    });
  };

  const checkReminderTimes = () => {
    if (myAssignments.length === 0) return;

    const now = new Date();
    const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    
    myAssignments.forEach(assignment => {
      const reminderTimes = assignment.task?.reminderTimes || [];
      
      reminderTimes.forEach(time => {
        if (time === currentTime) {
          showWarning(`🔔 Reminder: Time to do "${assignment.task?.name}"!`);
        }
      });
    });
  };

  useEffect(() => {
    loadDashboardData();
    
    // Check for due tasks every minute
    const interval = setInterval(() => {
      checkDueTasks();
      checkReminderTimes();
    }, 60000); // 1 minute

    checkDueTasks(); // Check immediately on load
    checkReminderTimes(); // Check reminder times immediately
    
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadDashboardData = async () => {
    try {
      const [groupsRes, myAssignmentsRes, allAssignmentsRes] = await Promise.all([
        groupsAPI.getAll(),
        tasksAPI.getMyAssignments(),
        tasksAPI.getAllGroupAssignments()
      ]);
      setGroups(groupsRes.data);
      setMyAssignments(myAssignmentsRes.data);
      setAllAssignments(allAssignmentsRes.data);
    } catch (error) {
      console.error("Failed to load dashboard data:", error);
      showError("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  const getDueStatus = (dueDate) => {
    const now = new Date();
    const due = new Date(dueDate);
    const hoursUntilDue = (due - now) / (1000 * 60 * 60);

    if (hoursUntilDue < 0) return "overdue";
    if (hoursUntilDue <= 24) return "due-soon";
    return "normal";
  };

  const handleCompleteTask = async (assignmentId) => {
    try {
      await tasksAPI.completeAssignment(assignmentId, "");
      showSuccess("✅ Task completed successfully! +10 points");
      
      // Reload all data to refresh everything including notification count
      await loadDashboardData();
      
      // Close reminder dropdown if open
      setShowReminders(false);
    } catch (error) {
      showError("Failed to complete task: " + (error.response?.data?.error || error.message));
    }
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="dashboard">
      <nav className="navbar">
        <div className="nav-left">
          <h1>🔄 CycleMate</h1>
        </div>
        <div className="nav-right">
          <span className="user-info">
            👤 {user?.name} | Score: {user?.score || 0} ⭐
          </span>
          <div className="reminder-bell-container">
            <button 
              className={`reminder-bell ${myAssignments.length > 0 ? 'has-reminders' : ''}`}
              onClick={() => setShowReminders(!showReminders)}
              title="View reminders"
            >
              🔔
              {myAssignments.length > 0 && (
                <span className="reminder-count">{myAssignments.length}</span>
              )}
            </button>
            {showReminders && (
              <ReminderDropdown 
                assignments={myAssignments}
                onClose={() => setShowReminders(false)}
                onComplete={handleCompleteTask}
                getDueStatus={getDueStatus}
              />
            )}
          </div>
          <button onClick={logout} className="logout-btn">Logout</button>
        </div>
      </nav>

      <div className="dashboard-container">
        <div className="section">
          <div className="section-header">
            <h2>📋 My Pending Tasks</h2>
          </div>
          
          {myAssignments.length === 0 ? (
            <div className="empty-state">
              <p>🎉 No pending tasks! You're all caught up.</p>
            </div>
          ) : (
            <div className="assignments-grid">
              {myAssignments.map((assignment) => {
                const dueStatus = getDueStatus(assignment.dueDate);
                return (
                  <div key={assignment._id} className={`assignment-card task-${dueStatus}`}>
                    <h3>{assignment.task?.name}</h3>
                    <p className="task-desc">{assignment.task?.description}</p>
                    <div className="task-meta">
                      <span className="group-name">📍 {assignment.group?.name}</span>
                      <span className={`due-date ${dueStatus}`}>
                        {dueStatus === "overdue" && "🚨 OVERDUE: "}
                        {dueStatus === "due-soon" && "⚠️ Due Soon: "}
                        {dueStatus === "normal" && "⏰ Due: "}
                        {new Date(assignment.dueDate).toLocaleDateString()}
                      </span>
                    </div>
                    <button
                      onClick={() => handleCompleteTask(assignment._id)}
                      className="complete-btn"
                    >
                      ✓ Mark Complete
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="section">
          <div className="section-header">
            <h2>👨‍👩‍👧‍👦 All Family Tasks</h2>
          </div>
          
          {allAssignments.length === 0 ? (
            <div className="empty-state">
              <p>🎉 No pending tasks in your groups!</p>
            </div>
          ) : (
            <div className="assignments-grid">
              {allAssignments.map((assignment) => {
                const dueStatus = getDueStatus(assignment.dueDate);
                const isMyTask = assignment.assignedTo._id === user?.id;
                return (
                  <div key={assignment._id} className={`assignment-card task-${dueStatus} ${isMyTask ? 'my-task' : ''}`}>
                    <div className="task-header">
                      <h3>{assignment.task?.name}</h3>
                      <span className="assignee-badge">
                        👤 {assignment.assignedTo.name}
                      </span>
                    </div>
                    <p className="task-desc">{assignment.task?.description}</p>
                    <div className="task-meta">
                      <span className="group-name">📍 {assignment.group?.name}</span>
                      <span className={`due-date ${dueStatus}`}>
                        {dueStatus === "overdue" && "🚨 OVERDUE: "}
                        {dueStatus === "due-soon" && "⚠️ Due Soon: "}
                        {dueStatus === "normal" && "⏰ Due: "}
                        {new Date(assignment.dueDate).toLocaleDateString()}
                      </span>
                    </div>
                    <button
                      onClick={() => handleCompleteTask(assignment._id)}
                      className="complete-btn"
                    >
                      ✓ Mark Complete
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="section">
          <div className="section-header">
            <h2>👥 My Groups</h2>
            <div className="header-actions">
              <button onClick={() => setShowCreateGroup(true)} className="action-btn">
                ➕ Create Group
              </button>
              <button onClick={() => setShowJoinGroup(true)} className="action-btn">
                🔗 Join Group
              </button>
            </div>
          </div>

          {groups.length === 0 ? (
            <div className="empty-state">
              <p>You haven't joined any groups yet.</p>
              <p>Create a new group or join an existing one!</p>
            </div>
          ) : (
            <div className="groups-grid">
              {groups.map((group) => (
                <div
                  key={group._id}
                  className="group-card"
                  onClick={() => navigate(`/group/${group._id}`)}
                >
                  <h3>{group.name}</h3>
                  <p>{group.description}</p>
                  <div className="group-info">
                    <span>👥 {group.members.length} members</span>
                    <span className="invite-code">Code: {group.inviteCode}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showCreateGroup && (
        <CreateGroupModal
          onClose={() => setShowCreateGroup(false)}
          onSuccess={loadDashboardData}
        />
      )}

      {showJoinGroup && (
        <JoinGroupModal
          onClose={() => setShowJoinGroup(false)}
          onSuccess={loadDashboardData}
        />
      )}
    </div>
  );
};

const ReminderDropdown = ({ assignments, onClose, onComplete, getDueStatus }) => {
  if (assignments.length === 0) {
    return (
      <div className="reminder-dropdown">
        <div className="reminder-dropdown-header">
          <span>🔔 Reminders</span>
          <button onClick={onClose} className="close-dropdown">×</button>
        </div>
        <div className="reminder-empty">
          <p>🎉 No pending tasks!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="reminder-dropdown">
      <div className="reminder-dropdown-header">
        <span>🔔 Reminders ({assignments.length})</span>
        <button onClick={onClose} className="close-dropdown">×</button>
      </div>
      {assignments.map(assignment => {
        const dueStatus = getDueStatus(assignment.dueDate);
        return (
          <div key={assignment._id} className={`reminder-item task-${dueStatus}`}>
            <div className="reminder-item-title">{assignment.task?.name}</div>
            <div className="reminder-item-details">
              <span>📍 {assignment.group?.name}</span>
              <span className={dueStatus}>
                {dueStatus === "overdue" && "🚨 OVERDUE"}
                {dueStatus === "due-soon" && "⚠️ Due Soon"}
                {dueStatus === "normal" && "⏰ Upcoming"}
              </span>
              <span>Due: {new Date(assignment.dueDate).toLocaleString()}</span>
            </div>
            <button 
              onClick={() => onComplete(assignment._id)}
              className="reminder-complete-btn"
            >
              ✓ Complete
            </button>
          </div>
        );
      })}
    </div>
  );
};

const CreateGroupModal = ({ onClose, onSuccess }) => {
  const { showSuccess, showError } = useNotifications();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await groupsAPI.create({ name, description });
      showSuccess("✅ Group created successfully!");
      onSuccess();
      onClose();
    } catch (error) {
      showError("Failed to create group: " + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h2>Create New Group</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Group Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Roommates, Family, Team"
              required
            />
          </div>
          <div className="form-group">
            <label>Description (optional)</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this group for?"
              rows="3"
            />
          </div>
          <div className="modal-actions">
            <button type="button" onClick={onClose} className="cancel-btn">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="submit-btn">
              {loading ? "Creating..." : "Create Group"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const JoinGroupModal = ({ onClose, onSuccess }) => {
  const { showSuccess, showError } = useNotifications();
  const [inviteCode, setInviteCode] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await groupsAPI.join(inviteCode.toUpperCase());
      showSuccess("✅ Joined group successfully!");
      onSuccess();
      onClose();
    } catch (error) {
      showError("Failed to join group: " + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h2>Join a Group</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Invite Code</label>
            <input
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder="Enter 6-character code"
              maxLength="6"
              required
              style={{ textTransform: "uppercase" }}
            />
          </div>
          <div className="modal-actions">
            <button type="button" onClick={onClose} className="cancel-btn">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="submit-btn">
              {loading ? "Joining..." : "Join Group"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Dashboard;
