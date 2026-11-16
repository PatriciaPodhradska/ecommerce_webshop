import { Clock, Mail, MessageCircle, Send } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export default function SupportPage() {
    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-xl font-semibold">Customer Support</h2>
                <p className="text-sm text-muted-foreground">Questions about an order or your account? We're here to help.</p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <MessageCircle className="h-5 w-5" />
                        Live chat
                    </CardTitle>
                    <CardDescription>Chat with our support team.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex h-72 flex-col items-center justify-center rounded-lg border border-dashed bg-muted/30 text-center">
                        <MessageCircle className="mb-3 h-10 w-10 text-muted-foreground" />
                        <p className="font-medium">Live chat is coming soon</p>
                        <p className="text-sm text-muted-foreground">Your conversations with our team will appear here.</p>
                    </div>
                    <div className="mt-3 flex gap-2">
                        <Input placeholder="Type a message..." disabled aria-label="Chat message" />
                        <Button disabled aria-label="Send message">
                            <Send className="h-4 w-4" />
                        </Button>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Other ways to reach us</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                    <p className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        <a href="mailto:support@eshop.local" className="text-blue-600 hover:underline">
                            support@eshop.local
                        </a>
                    </p>
                    <p className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        Monday to Friday, 9:00–17:00
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}
