interface TrophyCardProps {
  species: string;
  count: number;
  lastHuntDate: string | null;
  bestDistance: number | null;
}

const getSpeciesImage = (species: string): string => {
  const imageMap: Record<string, string> = {
    elk: "https://pixabay.com/get/g56b94a77dd958d04e14c423bce9ec7e26d6e0f27d2cd48ed425ce15640c24f4d30eaeb0f4a17efdba1a604c98758d25c3f30546f6f9bb04eca004fbeaeb7a386_1280.jpg",
    deer: "https://images.unsplash.com/photo-1544550285-f813152fb2fd?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&h=200",
    turkey: "https://pixabay.com/get/g3435f4e66f76863bb613ad14ba16ca20098dead7badca847245884068077c4ef3df0b0e74522a0c7f690272626fd7039fdb03645cffbe6791f14a979d86f48db_1280.jpg",
    moose: "https://pixabay.com/get/gfd58b7b8adf5219fb4b5ce7b103efd0543d16955fd2ae588ce7972513dc5abb12610ffcb591b3c8f63d42c8fb0c715a7ef8afeab016d4664ee8795d0486d3768_1280.jpg",
    bear: "https://pixabay.com/get/ge21790604c892ad0a544bdcc4b71f05d1174f57ef5848d2e0b93002049ea4d7aeb1d49aa5f1843ee9f1271faa0df783bec81f61224a2d953515c399b12db631f_1280.jpg",
    boar: "https://pixabay.com/get/g004dbf20a24b746385f57cae85055c83fc567bda7d962fd896c504e7b46229643463a68c8e42ce90b03b6c37650b420e141eb8f404c0c08e40c201460fc056be_1280.jpg",
    antelope: "https://images.unsplash.com/photo-1564349683136-77e08dba1ef7?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&h=200",
    rabbit: "https://pixabay.com/get/g5afaa5ff616249759361cab6ea427279f97fc1a73822886d18e3325000e1b2a1428560ca0b31ed73469f7458eead8f845f8f691746ff2cb65b0b999fa16ec316_1280.jpg",
  };
  
  return imageMap[species] || imageMap.deer;
};

const getSpeciesDisplayName = (species: string): string => {
  const nameMap: Record<string, string> = {
    elk: "Elk",
    deer: "White-tailed Deer",
    turkey: "Wild Turkey",
    moose: "Moose",
    bear: "Black Bear",
    boar: "Wild Boar",
    antelope: "Pronghorn",
    rabbit: "Cottontail Rabbit",
  };
  
  return nameMap[species] || species.charAt(0).toUpperCase() + species.slice(1);
};

export default function TrophyCard({ species, count, lastHuntDate, bestDistance }: TrophyCardProps) {
  const handleClick = () => {
    window.location.href = `/hunts/${species}`;
  };

  const formatDate = (dateString: string | null): string => {
    if (!dateString) return "No hunts";
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      year: 'numeric'
    });
  };

  return (
    <div 
      onClick={handleClick}
      className="bg-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer transform hover:-translate-y-1"
    >
      <div className="p-6 text-center">
        <img 
          src={getSpeciesImage(species)} 
          alt={`${species} trophy`} 
          className="w-20 h-20 mx-auto mb-4 rounded-full object-cover border-4 border-warm-brown"
        />
        <h3 className="font-bold text-xl text-charcoal mb-2">
          {getSpeciesDisplayName(species)}
        </h3>
        <div className="flex items-center justify-center mb-3">
          <span className="text-3xl font-bold text-forest">{count}</span>
        </div>
        <div className="text-sm text-gray-500 space-y-1">
          <p>
            <svg className="inline w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 24 24">
              <path d="M19 3h-1V1h-2v2H8V1H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM5 19V8h14v11H5z"/>
            </svg>
            Senast: {formatDate(lastHuntDate)}
          </p>
          <p>
            <svg className="inline w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2L13.09 8.26L22 9L13.09 9.74L12 16L10.91 9.74L2 9L10.91 8.26L12 2Z"/>
            </svg>
            Bästa: {bestDistance ? `${bestDistance} m` : 'Ej angivet'}
          </p>
        </div>
      </div>
    </div>
  );
}
