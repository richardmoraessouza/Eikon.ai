"use client";

import { useParams } from 'next/navigation';
import ProfileGroup from '@/components/groupCharacter/profile_group/profile_group';

// Resolve the group-specific route parameter and mount the group conversation view.
export default function GroupPage() {
    const params = useParams<{ id: string }>();
    return <ProfileGroup groupId={params.id} />;
}
