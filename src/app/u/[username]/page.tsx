import React from 'react';
import { VisitorProfileView } from '@/components/profile/VisitorProfileView';

export default function UserProfileRoute({ params }: { params: { username: string } }) {
  return <VisitorProfileView username={params.username} />;
}
