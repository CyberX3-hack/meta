export default function MemberSidebar({ members }) {
  const onlineMembers = members.filter(m => m.status === 'online');
  const offlineMembers = members.filter(m => m.status !== 'online');

  return (
    <div className="member-sidebar">
      {onlineMembers.length > 0 && (
        <div className="member-category">
          <h4>ONLINE — {onlineMembers.length}</h4>
          {onlineMembers.map(member => (
            <div key={member.id} className="member-item">
              <div className="member-avatar-wrapper">
                <img src={member.avatar} alt="" className="member-avatar" />
                <div className="status-dot online"></div>
              </div>
              <div className="member-info">
                <span className={`member-name ${member.role === 'owner' ? 'owner' : ''}`}>
                  {member.username}
                </span>
                {member.role === 'owner' && <span className="role-badge">Owner</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {offlineMembers.length > 0 && (
        <div className="member-category">
          <h4>OFFLINE — {offlineMembers.length}</h4>
          {offlineMembers.map(member => (
            <div key={member.id} className="member-item offline">
              <div className="member-avatar-wrapper">
                <img src={member.avatar} alt="" className="member-avatar" />
                <div className="status-dot offline"></div>
              </div>
              <div className="member-info">
                <span className={`member-name ${member.role === 'owner' ? 'owner' : ''}`}>
                  {member.username}
                </span>
                {member.role === 'owner' && <span className="role-badge">Owner</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
