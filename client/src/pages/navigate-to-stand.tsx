import NavigateToStand from '@/components/mobile/NavigateToStand';

export default function NavigateToStandPage() {
  const handleMenuOpen = () => {
    console.log('Menu button clicked - slide up menu to be implemented');
  };

  return (
    <NavigateToStand onMenuOpen={handleMenuOpen} />
  );
}