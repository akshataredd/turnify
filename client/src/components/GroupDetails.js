import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { groupsAPI, tasksAPI } from "../api";
import { useAuth } from "../AuthContext";
import "./GroupDetails.css";

const GroupDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [group, setGroup] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [activeTab, setActiveTab] = useState("tasks");
  const [loading, setLoading] = useState(true);
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);

  useEffect(() => {
    loadGroupData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const loadGroupData = async () => {
    try {
      const [groupRes, tasksRes, assignmentsRes, leaderboardRes] = await Promise.all([
        groupsAPI.getById(id),
        tasksAPI.getByGroup(id),
        tasksAPI.getGroupAssignments(id),
        groupsAPI.getLeaderboard(id)
      ]);
      setGroup(groupRes.data);
      setTasks(tasksRes.data);
      setAssignments(assignmentsRes.data);
      setLeaderboard(leaderboardRes.data);
    } catch (error) {
      console.error("Failed to load group data:", error);
      alert("Failed to load group data");
      navigate("/dashboard");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm("Are you sure you want to delete this task?")) return;

    try {
      await tasksAPI.deleteTask(taskId);
      alert("✅ Task deleted successfully!");
      loadGroupData();
    } catch (error) {
      alert("Failed to delete task: " + (error.response?.data?.error || error.message));
    }
  };

  const handleRemoveMember = async (memberId) => {
    if (!window.confirm("Are you sure you want to remove this member?")) return;

    try {
      await groupsAPI.removeMember(id, memberId);
      alert("✅ Member removed successfully!");
      loadGroupData();
    } catch (error) {
      alert("Failed to remove member: " + (error.response?.data?.error || error.message));
    }
  };

  if (loading) {
    return <div className="loading">Loading group details...</div>;
  }

  if (!group) {
    return <div className="loading">Group not found</div>;
  }

  const isAdmin = group.admin._id === user?.id;

  return (
    <div className="group-details">
      <div className="group-header">
        <button onClick={() => navigate("/dashboard")} className="back-btn">
          ← Back to Dashboard
        </button>
        <div className="group-title">
          <h1>{group.name}</h1>
          <p>{group.description}</p>
          <div className="group-meta">
            <span>👥 {group.members.length} members</span>
            <span className="invite-code-box">
              Invite Code: <strong>{group.inviteCode}</strong>
            </span>
          </div>
        </div>
      </div>

      <div className="tabs">
        <button
          className={activeTab === "tasks" ? "active" : ""}
          onClick={() => setActiveTab("tasks")}
        >
          📋 Tasks
        </button>
        <button
          className={activeTab === "assignments" ? "active" : ""}
          onClick={() => setActiveTab("assignments")}
        >
          📊 History
        </button>
        <button
          className={activeTab === "leaderboard" ? "active" : ""}
          onClick={() => setActiveTab("leaderboard")}
        >
          🏆 Leaderboard
        </button>
      </div>

      <div className="tab-content">
        {activeTab === "tasks" && (
          <div className="tasks-tab">
            <div className="tab-header">
              <h2>Active Tasks</h2>
              <button onClick={() => setShowCreateTask(true)} className="add-task-btn">
                ➕ Add Task
              </button>
            </div>

            {tasks.length === 0 ? (
              <div className="empty-state">
                <p>No tasks yet. Create one to get started!</p>
              </div>
            ) : (
              <div className="tasks-list">
                {tasks.map((task) => (
                  <div key={task._id} className="task-item">
                    <div className="task-info">
                      <h3>{task.name}</h3>
                      <p>{task.description}</p>
                      <div className="task-details">
                        <span className="frequency">🔄 {task.frequency}</span>
                        <span className="rotation">
                          👥 Rotation: {task.rotationOrder.map(u => u.name).join(" → ")}
                        </span>
                      </div>
                    </div>
                    {(isAdmin || task.createdBy._id === user?.id) && (
                      <button
                        onClick={() => handleDeleteTask(task._id)}
                        className="delete-task-btn"
                      >
                        🗑️
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "assignments" && (
          <div className="assignments-tab">
            <h2>Assignment History</h2>
            {assignments.length === 0 ? (
              <div className="empty-state">
                <p>No assignment history yet.</p>
              </div>
            ) : (
              <div className="history-table">
                <table>
                  <thead>
                    <tr>
                      <th>Task</th>
                      <th>Assigned To</th>
                      <th>Due Date</th>
                      <th>Status</th>
                      <th>Completed By</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assignments.map((assignment) => (
                      <tr key={assignment._id}>
                        <td>{assignment.task?.name}</td>
                        <td>{assignment.assignedTo?.name}</td>
                        <td>{new Date(assignment.dueDate).toLocaleDateString()}</td>
                        <td>
                          <span className={`status-badge ${assignment.status}`}>
                            {assignment.status === "completed" && "✅ Completed"}
                            {assignment.status === "missed" && "❌ Missed"}
                            {assignment.status === "pending" && "⏳ Pending"}
                          </span>
                        </td>
                        <td>
                          {assignment.completedBy?.name || "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === "leaderboard" && (
          <div className="leaderboard-tab">
            <div className="tab-header">
              <h2>🏆 Member Rankings</h2>
              {isAdmin && (
                <button onClick={() => setShowAddMember(true)} className="add-task-btn">
                  ➕ Add Member
                </button>
              )}
            </div>
            <div className="leaderboard">
              {leaderboard.map((member, index) => (
                <div key={member.user._id} className="leaderboard-item">
                  <div className="rank">
                    {index === 0 && "🥇"}
                    {index === 1 && "🥈"}
                    {index === 2 && "🥉"}
                    {index > 2 && `#${index + 1}`}
                  </div>
                  <div className="member-info">
                    <h3>{member.user.name}</h3>
                    <p>{member.user.email}</p>
                  </div>
                  <div className="member-stats">
                    <div className="stat">
                      <span className="stat-value">{member.score}</span>
                      <span className="stat-label">Score</span>
                    </div>
                    <div className="stat">
                      <span className="stat-value">{member.completedTasks}</span>
                      <span className="stat-label">Completed</span>
                    </div>
                    <div className="stat">
                      <span className="stat-value">{member.missedTasks}</span>
                      <span className="stat-label">Missed</span>
                    </div>
                  </div>
                  {isAdmin && member.user._id !== group.admin._id && (
                    <button
                      onClick={() => handleRemoveMember(member.user._id)}
                      className="delete-task-btn"
                      title="Remove member"
                    >
                      🗑️
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {showCreateTask && (
        <CreateTaskModal
          group={group}
          onClose={() => setShowCreateTask(false)}
          onSuccess={loadGroupData}
        />
      )}
      
      {showAddMember && (
        <AddMemberModal
          groupId={id}
          onClose={() => setShowAddMember(false)}
          onSuccess={loadGroupData}
        />
      )}
    </div>
  );
};

const AddMemberModal = ({ groupId, onClose, onSuccess }) => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await groupsAPI.addMember(groupId, { name, email });
      alert("✅ Member added successfully!");
      onSuccess();
      onClose();
    } catch (error) {
      alert("Failed to add member: " + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h2>Add Family Member</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Mom, Dad, Brother"
              required
            />
          </div>

          <div className="form-group">
            <label>Email (optional)</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Optional"
            />
          </div>

          <div className="modal-actions">
            <button type="button" onClick={onClose} className="cancel-btn">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="submit-btn">
              {loading ? "Adding..." : "Add Member"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const CreateTaskModal = ({ group, onClose, onSuccess }) => {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [frequency, setFrequency] = useState("daily");
  const [customDays, setCustomDays] = useState(1);
  const [selectedMembers, setSelectedMembers] = useState(
    group.members.map(m => m.user._id)
  );
  const [reminderTimes, setReminderTimes] = useState([""]);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (selectedMembers.length === 0) {
      alert("Please select at least one member for rotation");
      return;
    }

    // Filter out empty reminder times
    const validReminderTimes = reminderTimes.filter(time => time !== "");

    setLoading(true);

    try {
      await tasksAPI.create({
        name,
        description,
        groupId: group._id,
        frequency,
        customDays: frequency === "custom" ? customDays : undefined,
        rotationOrder: selectedMembers,
        reminderTimes: validReminderTimes
      });
      alert("✅ Task created successfully!");
      onSuccess();
      onClose();
    } catch (error) {
      alert("Failed to create task: " + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  const toggleMember = (memberId) => {
    setSelectedMembers(prev =>
      prev.includes(memberId)
        ? prev.filter(id => id !== memberId)
        : [...prev, memberId]
    );
  };

  const addReminderTime = () => {
    setReminderTimes([...reminderTimes, ""]);
  };

  const removeReminderTime = (index) => {
    setReminderTimes(reminderTimes.filter((_, i) => i !== index));
  };

  const updateReminderTime = (index, value) => {
    const updated = [...reminderTimes];
    updated[index] = value;
    setReminderTimes(updated);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content large" onClick={(e) => e.stopPropagation()}>
        <h2>Create New Task</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Task Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Clean kitchen"
              required
            />
          </div>

          <div className="form-group">
            <label>Description (optional)</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Details about the task"
              rows="3"
            />
          </div>

          <div className="form-group">
            <label>Frequency</label>
            <select value={frequency} onChange={(e) => setFrequency(e.target.value)}>
              <option value="daily">Daily</option>
              <option value="every-2-days">Every 2 Days</option>
              <option value="every-3-days">Every 3 Days</option>
              <option value="weekly">Weekly</option>
              <option value="custom">Custom</option>
            </select>
          </div>

          {frequency === "custom" && (
            <div className="form-group">
              <label>Number of Days</label>
              <input
                type="number"
                min="1"
                max="30"
                value={customDays}
                onChange={(e) => setCustomDays(parseInt(e.target.value))}
              />
            </div>
          )}

          <div className="form-group">
            <label>Reminder Times (optional)</label>
            <p style={{ fontSize: '0.9rem', color: '#666', marginBottom: '10px' }}>
              Select specific times to receive notifications for this task
            </p>
            {reminderTimes.map((time, index) => (
              <div key={index} style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => updateReminderTime(index, e.target.value)}
                  style={{ flex: 1 }}
                />
                {reminderTimes.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeReminderTime(index)}
                    className="cancel-btn"
                    style={{ padding: '8px 15px' }}
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
            {reminderTimes.length < 5 && (
              <button
                type="button"
                onClick={addReminderTime}
                className="action-btn"
                style={{ marginTop: '10px', padding: '8px 15px', fontSize: '0.9rem' }}
              >
                ➕ Add Time
              </button>
            )}
          </div>

          <div className="form-group">
            <label>Rotation Order (select members)</label>
            <div className="members-selection">
              {group.members.map((member) => (
                <div
                  key={member.user._id}
                  className={`member-checkbox ${selectedMembers.includes(member.user._id) ? "selected" : ""}`}
                  onClick={() => toggleMember(member.user._id)}
                >
                  <input
                    type="checkbox"
                    checked={selectedMembers.includes(member.user._id)}
                    onChange={() => {}}
                  />
                  <span>{member.user.name}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" onClick={onClose} className="cancel-btn">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="submit-btn">
              {loading ? "Creating..." : "Create Task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default GroupDetails;
