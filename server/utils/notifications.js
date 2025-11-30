import Group from "../models/Group.js";

// Send notification to all group members except the one who completed the task
export const notifyGroupMembers = async (groupId, completedByUserId, taskName, message) => {
  try {
    const group = await Group.findById(groupId).populate("members.user", "name email");
    
    if (!group) return;

    const notifications = [];
    
    // Notify all members except the one who completed the task
    group.members.forEach(member => {
      if (member.user._id.toString() !== completedByUserId.toString()) {
        notifications.push({
          userId: member.user._id,
          userName: member.user.name,
          userEmail: member.user.email,
          message: message,
          taskName: taskName,
          groupName: group.name,
          timestamp: new Date()
        });
      }
    });

    // In a real application, you would:
    // 1. Send emails using nodemailer
    // 2. Send SMS using Twilio
    // 3. Send push notifications
    // 4. Store in a Notification collection in database
    
    // For now, we'll log to console
    console.log("\n📬 NOTIFICATIONS SENT:");
    notifications.forEach(notif => {
      console.log(`   ✉️  To: ${notif.userName} (${notif.userEmail})`);
      console.log(`   📝 Message: ${notif.message}`);
      console.log(`   🏠 Group: ${notif.groupName}`);
      console.log(`   ⏰ Time: ${notif.timestamp.toLocaleString()}\n`);
    });

    return notifications;
  } catch (error) {
    console.error("Error sending notifications:", error);
  }
};

// Notify about missed task
export const notifyMissedTask = async (groupId, assignedUserId, taskName) => {
  try {
    const group = await Group.findById(groupId).populate("members.user", "name email");
    
    if (!group) return;

    const assignedMember = group.members.find(
      m => m.user._id.toString() === assignedUserId.toString()
    );

    if (assignedMember) {
      const notification = {
        userId: assignedMember.user._id,
        userName: assignedMember.user.name,
        userEmail: assignedMember.user.email,
        message: `⚠️ You missed the task "${taskName}" in group "${group.name}". -5 points.`,
        taskName: taskName,
        groupName: group.name,
        timestamp: new Date()
      };

      console.log("\n⚠️  MISSED TASK NOTIFICATION:");
      console.log(`   To: ${notification.userName} (${notification.userEmail})`);
      console.log(`   Message: ${notification.message}`);
      console.log(`   Time: ${notification.timestamp.toLocaleString()}\n`);

      return notification;
    }
  } catch (error) {
    console.error("Error sending missed task notification:", error);
  }
};

// Notify about new task assignment
export const notifyNewAssignment = async (groupId, assignedUserId, taskName, dueDate) => {
  try {
    const group = await Group.findById(groupId).populate("members.user", "name email");
    
    if (!group) return;

    const assignedMember = group.members.find(
      m => m.user._id.toString() === assignedUserId.toString()
    );

    if (assignedMember) {
      const notification = {
        userId: assignedMember.user._id,
        userName: assignedMember.user.name,
        userEmail: assignedMember.user.email,
        message: `🔔 New task assigned: "${taskName}" in group "${group.name}". Due: ${new Date(dueDate).toLocaleDateString()}`,
        taskName: taskName,
        groupName: group.name,
        dueDate: dueDate,
        timestamp: new Date()
      };

      console.log("\n🔔 NEW ASSIGNMENT NOTIFICATION:");
      console.log(`   To: ${notification.userName} (${notification.userEmail})`);
      console.log(`   Message: ${notification.message}`);
      console.log(`   Time: ${notification.timestamp.toLocaleString()}\n`);

      return notification;
    }
  } catch (error) {
    console.error("Error sending new assignment notification:", error);
  }
};
