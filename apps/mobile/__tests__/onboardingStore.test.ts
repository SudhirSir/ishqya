import { useOnboardingStore } from '@/store/useOnboardingStore';

describe('useOnboardingStore', () => {
  beforeEach(() => {
    useOnboardingStore.getState().resetOnboarding();
  });

  it('keeps sensitive profile attributes private by default', () => {
    const { privacy, enableApproximateLocation } = useOnboardingStore.getState();
    expect(privacy.showAge).toBe(false);
    expect(privacy.showGender).toBe(false);
    expect(privacy.showApproximateDistance).toBe(false);
    expect(privacy.showOnlineStatus).toBe(false);
    expect(enableApproximateLocation).toBe(false);
  });

  it('toggles array items and resets cleanly', () => {
    const store = useOnboardingStore.getState();
    store.toggleArrayItem('interests', 'Indie Music');
    expect(useOnboardingStore.getState().interests).toContain('Indie Music');

    store.toggleArrayItem('interests', 'Indie Music');
    expect(useOnboardingStore.getState().interests).not.toContain('Indie Music');

    store.updatePrivacy('showAge', true);
    expect(useOnboardingStore.getState().privacy.showAge).toBe(true);

    store.resetOnboarding();
    expect(useOnboardingStore.getState().privacy.showAge).toBe(false);
  });
});
