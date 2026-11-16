import { AddressBook } from '@/components/account/AddressBook';
import { ChangePasswordForm } from '@/components/account/ChangePasswordForm';
import { ProfileForm } from '@/components/account/ProfileForm';

export default function ProfilePage() {
    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-xl font-semibold">Account & Profile</h2>
                <p className="text-sm text-muted-foreground">Manage your personal details, password and addresses.</p>
            </div>
            <ProfileForm />
            <AddressBook />
            <ChangePasswordForm />
        </div>
    );
}
