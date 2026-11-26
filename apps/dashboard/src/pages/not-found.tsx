import { Card, CardContent } from '@/components/ui/card';
import { AlertCircle } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="palette-not-found">
      <Card className="palette-not-found-card w-full max-w-md mx-4">
        <CardContent className="pt-6">
          <div className="flex mb-4 gap-2">
            <AlertCircle className="h-8 w-8 palette-muted-icon" />
            <h1 className="palette-heading text-2xl font-bold">
              404 Page Not Found
            </h1>
          </div>

          <p className="palette-muted mt-4 text-sm">
            Did you forget to add the page to the router?
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
