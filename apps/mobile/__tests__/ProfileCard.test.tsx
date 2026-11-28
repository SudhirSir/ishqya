import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ProfileCard } from '@/components/profile/ProfileCard';
import { ProfileCardData } from '@/types/profile';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

const baseProfile: ProfileCardData = {
  id: 'user-1',
  displayName: 'Meera',
  age: 24,
  showAge: false,
  bio: 'Filter coffee, indie playlists, and sunset walks.',
  photos: [],
  interests: ['Indie Music', 'Specialty Coffee'],
  commonInterests: ['Indie Music'],
  languages: ['English', 'Hindi'],
  isVerified: true,
};

describe('ProfileCard', () => {
  it('hides age when showAge is false and displays it when true', async () => {
    const { getByText, rerender } = await render(<ProfileCard profile={baseProfile} />);
    expect(getByText('Meera')).toBeTruthy();

    await rerender(<ProfileCard profile={{ ...baseProfile, showAge: true }} />);
    expect(getByText('Meera, 24')).toBeTruthy();
  });

  it('fires pass, super like, and like callbacks', async () => {
    const onPass = jest.fn();
    const onSuperLike = jest.fn();
    const onLike = jest.fn();

    const { getByTestId } = await render(
      <ProfileCard
        profile={baseProfile}
        onPass={onPass}
        onSuperLike={onSuperLike}
        onLike={onLike}
      />
    );

    await fireEvent.press(getByTestId('profile-card-pass'));
    await fireEvent.press(getByTestId('profile-card-superlike'));
    await fireEvent.press(getByTestId('profile-card-like'));

    expect(onPass).toHaveBeenCalledWith('user-1');
    expect(onSuperLike).toHaveBeenCalledWith('user-1');
    expect(onLike).toHaveBeenCalledWith('user-1');
  });
});
