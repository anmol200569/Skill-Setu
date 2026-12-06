import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Card, CardContent } from './Card';
import { Button } from './Button';

export function EmptyState({
  icon,
  title,
  description,
  action
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <Card>
      <CardContent className="py-14 text-center space-y-3">
        {icon && <div className="flex justify-center text-muted-foreground">{icon}</div>}
        <h3 className="font-serif text-lg font-bold text-foreground">{title}</h3>
        <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">{description}</p>
        {action && <div className="pt-2">{action}</div>}
      </CardContent>
    </Card>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <Card>
      <CardContent className="py-12 text-center space-y-3">
        <AlertCircle className="w-10 h-10 text-red-600 mx-auto" />
        <h3 className="font-serif text-lg font-bold text-foreground">{title}</h3>
        <p className="text-xs text-muted-foreground max-w-md mx-auto">{message}</p>
        {onRetry && (
          <Button size="sm" variant="outline" onClick={onRetry}>
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            Try Again
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

export function CardGridSkeleton({ count = 6, heightClass = 'h-52' }: { count?: number; heightClass?: string }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={`${heightClass} rounded-xl bg-card border border-border`} />
      ))}
    </div>
  );
}
