import React from 'react';
import { AlertCircle, Info, ShieldAlert } from 'lucide-react';

export default function DisclaimerBanner({ tone = 'info', title, children }) {
  const Icon = tone === 'danger' ? ShieldAlert : tone === 'warning' ? AlertCircle : Info;
  return (
    <div className={`banner banner-${tone}`} role="note">
      <Icon size={18} style={{ flexShrink: 0, marginTop: 2 }} />
      <div>
        {title && <strong style={{ display: 'block', marginBottom: 2 }}>{title}</strong>}
        <span>{children}</span>
      </div>
    </div>
  );
}
