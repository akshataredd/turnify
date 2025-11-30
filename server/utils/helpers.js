export const generateInviteCode = () => {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  return code;
};

export const calculateNextDueDate = (frequency, customDays = 1) => {
  const now = new Date();
  const tomorrow = new Date(now);
  
  switch(frequency) {
    case "daily":
      tomorrow.setDate(tomorrow.getDate() + 1);
      break;
    case "every-2-days":
      tomorrow.setDate(tomorrow.getDate() + 2);
      break;
    case "every-3-days":
      tomorrow.setDate(tomorrow.getDate() + 3);
      break;
    case "weekly":
      tomorrow.setDate(tomorrow.getDate() + 7);
      break;
    case "custom":
      tomorrow.setDate(tomorrow.getDate() + customDays);
      break;
    default:
      tomorrow.setDate(tomorrow.getDate() + 1);
  }
  
  tomorrow.setHours(23, 59, 59, 999); // End of day
  return tomorrow;
};

export const updateMemberScore = async (Group, groupId, userId, points) => {
  const group = await Group.findById(groupId);
  if (!group) return;
  
  const member = group.members.find(m => m.user.toString() === userId.toString());
  if (member) {
    member.score += points;
    if (points > 0) {
      member.completedTasks += 1;
    } else {
      member.missedTasks += 1;
    }
    await group.save();
  }
};
