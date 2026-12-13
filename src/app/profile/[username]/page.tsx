import React from 'react';
import { VisitorProfileView } from '@/components/profile/VisitorProfileView';

export default function ProfileUsernameRoute({ params }: { params: { username: string } }) {
  return <VisitorProfileView username={params.username} />;
}
