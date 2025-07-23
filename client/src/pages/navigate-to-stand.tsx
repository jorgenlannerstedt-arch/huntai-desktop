import MobileHuntInterface from '@/components/mobile/MobileHuntInterface';

export default function NavigateToStandPage() {
  return (
    <MobileHuntInterface
      huntName="Morgonjakten vid Bergvik"
      userName="Magnus Svensson"
      currentSat={1}
      totalSats={2}
      passName="S1"
    />
  );
}