import React from 'react';

interface TrustIndicatorProps {
  text: string;
  color: string;
}

const TrustIndicator: React.FC<TrustIndicatorProps> = ({ text, color }) => {
  return (
    <div className="flex items-center gap-2" role="status" aria-label={text}>
      <div className={`w-3 h-3 ${color} rounded-full`}></div>
      <span className="text-sm">{text}</span>
    </div>
  );
};

export default TrustIndicator;
