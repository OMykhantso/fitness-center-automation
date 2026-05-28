import { AlertCircle, CheckCircle, Info, AlertTriangle } from 'lucide-react';

type AlertType = 'success' | 'error' | 'warning' | 'info';

interface AlertProps {
  type: AlertType;
  title?: string;
  message: string;
}

const icons = {
  success: <CheckCircle className="w-5 h-5 text-green-400" />,
  error: <AlertCircle className="w-5 h-5 text-red-400" />,
  warning: <AlertTriangle className="w-5 h-5 text-yellow-400" />,
  info: <Info className="w-5 h-5 text-blue-400" />,
};

const bgColors = {
  success: 'bg-green-950 border border-green-700/50',
  error: 'bg-red-950 border border-red-700/50',
  warning: 'bg-yellow-950 border border-yellow-700/50',
  info: 'bg-blue-950 border border-blue-700/50',
};

const textColors = {
  success: 'text-green-200',
  error: 'text-red-200',
  warning: 'text-yellow-200',
  info: 'text-blue-200',
};

export default function Alert({ type, title, message }: AlertProps) {
  return (
    <div className={`${bgColors[type]} rounded-lg p-4 flex items-start space-x-3`}>
      <div className="flex-shrink-0 mt-0.5">{icons[type]}</div>
      <div className="flex-1">
        {title && <h3 className={`font-semibold ${textColors[type]}`}>{title}</h3>}
        <p className={`text-sm ${textColors[type]} ${title ? 'mt-1' : ''}`}>{message}</p>
      </div>
    </div>
  );
}
