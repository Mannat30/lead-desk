
 // Who can see which leads.
 // admin   - every lead
 // manager - every lead in their team
 // member  - leads in their team that are assigned to them or unassigned

export function leadScope(user) {
  // Admin can access every lead.
  if (user.role === 'admin') {
    return {
      where: '1 = 1',
      params: [],
    };
  }

  // Manager can access all leads belonging to their team.
  if (user.role === 'manager') {
    return {
      where: 'leads.team = ?',
      params: [user.team],
    };
  }

  // Member can access their own team's leads
  // that are assigned to them or unassigned.
  return {
    where: 'leads.team = ? AND (leads.owner_id = ? OR leads.owner_id IS NULL)',
    params: [user.team, user.id],
  };
}
