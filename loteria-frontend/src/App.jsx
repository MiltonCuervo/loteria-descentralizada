import { useState, useEffect } from "react";
import { ethers } from "ethers";
import "./App.css"; 

// Dirección decontrato desplegado en Sepolia
const CONTRACT_ADDRESS = "0x9285cf1F5280B6f724A68b19f04Ad321ACf79FF1";

// ABI 
const CONTRACT_ABI = [
  "function buyTokens(uint256 _amountOfTokens) external payable",
  "function returnTokens(uint256 _amountOfTokens) external",
  "function buyTickets(uint256 _ticketCount) external",
  "function getUserTickets(address _user) external view returns (uint256[] memory)",
  "function balanceOf(address account) external view returns (uint256)",
  "function generateWinner() external",
  "function recentWinner() external view returns (address)",
  "function winningTicket() external view returns (uint256)",
  "function ticketCounter() external view returns (uint256)"
];

function App() {
  const [walletAddress, setWalletAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  const [tkloBalance, setTkloBalance] = useState("0");
  const [userTickets, setUserTickets] = useState([]);
  const [globalTicketCounter, setGlobalTicketCounter] = useState("0");

  const [winnerAddress, setWinnerAddress] = useState("");
  const [winningTicketId, setWinningTicketId] = useState("");

  const [buyTokensInput, setBuyTokensInput] = useState("");
  const [returnTokensInput, setReturnTokensInput] = useState("");
  const [buyTicketsInput, setBuyTicketsInput] = useState("");

  const connectWallet = async () => {
    if (typeof window.ethereum !== "undefined") {
      try {
        setLoading(true);
        const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
        setWalletAddress(accounts[0]);
        setStatusMessage("Billetera conectada con éxito.");
      } catch (error) {
        console.error(error);
        setStatusMessage("Fallo al conectar la billetera.");
      } finally {
        setLoading(false);
      }
    } else {
      setStatusMessage("Por favor instala la extensión de MetaMask.");
    }
  };

  const updateContractData = async () => {
    if (!walletAddress || typeof window.ethereum === "undefined") return;

    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);

      const balance = await contract.balanceOf(walletAddress);
      setTkloBalance(ethers.formatUnits(balance, 18));

      const tickets = await contract.getUserTickets(walletAddress);
      setUserTickets(tickets.map(t => t.toString()));

      const counter = await contract.ticketCounter();
      setGlobalTicketCounter(counter.toString());

      const recentWin = await contract.recentWinner();
      const winTicket = await contract.winningTicket();
      setWinnerAddress(recentWin);
      setWinningTicketId(winTicket.toString());
    } catch (error) {
      console.error("Error al sincronizar datos:", error);
    }
  };

  useEffect(() => {
    if (walletAddress) {
      updateContractData();
    }
  }, [walletAddress]);

  const handleBuyTokens = async () => {
    if (!buyTokensInput || isNaN(buyTokensInput)) return;
    try {
      setLoading(true);
      setStatusMessage("Procesando compra de tokens en MetaMask...");
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

      const amountToBuy = ethers.parseUnits(buyTokensInput, 18);
      const ethCost = ethers.parseEther((parseFloat(buyTokensInput) * 0.001).toString());

      const tx = await contract.buyTokens(amountToBuy, { value: ethCost });
      setStatusMessage("Esperando confirmación de la red Sepolia...");
      await tx.wait();
      setStatusMessage(`¡Compra completada! Adquiriste ${buyTokensInput} TKLO.`);
      setBuyTokensInput("");
      updateContractData();
    } catch (error) {
      console.error(error);
      setStatusMessage("La compra de tokens ha fallado.");
    } finally {
      setLoading(false);
    }
  };

  const handleReturnTokens = async () => {
    if (!returnTokensInput || isNaN(returnTokensInput)) return;
    try {
      setLoading(true);
      setStatusMessage("Procesando devolución de tokens en MetaMask...");
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

      const amountToReturn = ethers.parseUnits(returnTokensInput, 18);

      const tx = await contract.returnTokens(amountToReturn);
      setStatusMessage("Esperando confirmación de la red Sepolia...");
      await tx.wait();
      setStatusMessage(`¡Devolución exitosa! Reembolsaste ${returnTokensInput} TKLO.`);
      setReturnTokensInput("");
      updateContractData();
    } catch (error) {
      console.error(error);
      setStatusMessage("La devolución de tokens ha fallado.");
    } finally {
      setLoading(false);
    }
  };

  const handleBuyTickets = async () => {
    if (!buyTicketsInput || isNaN(buyTicketsInput)) return;
    try {
      setLoading(true);
      setStatusMessage("Procesando compra de boletos en MetaMask...");
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

      const tx = await contract.buyTickets(buyTicketsInput);
      setStatusMessage("Esperando confirmación de la red Sepolia...");
      await tx.wait();
      setStatusMessage(`¡Éxito! Compraste ${buyTicketsInput} boletos de lotería.`);
      setBuyTicketsInput("");
      updateContractData();
    } catch (error) {
      console.error(error);
      setStatusMessage("La adquisición de boletos ha fallado.");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateWinner = async () => {
    try {
      setLoading(true);
      setStatusMessage("Iniciando sorteo en MetaMask (Solo Administrador)...");
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

      const tx = await contract.generateWinner();
      setStatusMessage("Sorteo en progreso. Esperando minado del bloque...");
      await tx.wait();
      setStatusMessage("¡Sorteo completado con éxito! Se han distribuido los premios.");
      updateContractData();
    } catch (error) {
      console.error(error);
      setStatusMessage("Error al ejecutar el sorteo (¿No eres el Owner?).");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <h1 className="app-title">Lotería Descentralizada</h1>
        <p className="app-subtitle">Universidad de Antioquia - Ingeniería de Sistemas</p>
      </header>

      {statusMessage && (
        <div className="status-bar">
          <span>💡 {statusMessage}</span>
        </div>
      )}

      {!walletAddress ? (
        <div className="connect-container">
          <button className="connect-button" onClick={connectWallet} disabled={loading}>
            {loading ? "Conectando..." : "Conectar MetaMask"}
          </button>
        </div>
      ) : (
        <main className="dashboard-grid">
          {/* Tarjeta 1: Cuenta del Usuario */}
          <section className="card">
            <h2>Billetera y Cuenta</h2>
            <p className="text"><strong>Dirección conectada:</strong></p>
            <p className="address-text">{walletAddress}</p>
            <div className="balance-container">
              <span className="balance-label">Balance de Tokens:</span>
              <span className="balance-value">{tkloBalance} TKLO</span>
            </div>
            <button className="btn btn-outline" onClick={updateContractData}>🔄 Sincronizar Datos</button>
          </section>

          {/* Tarjeta 2: Economía de Tokens */}
          <section className="card">
            <h2>Economía del Token (TKLO)</h2>
            <p className="small-text">Tasa de cambio: 1 TKLO = 0.001 ETH</p>
            
            <div className="input-group">
              <input
                className="input-field"
                placeholder="Cantidad a comprar"
                value={buyTokensInput}
                onChange={(e) => setBuyTokensInput(e.target.value)}
              />
              <button className="btn btn-primary" onClick={handleBuyTokens} disabled={loading}>Comprar</button>
            </div>

            <div className="input-group">
              <input
                className="input-field"
                placeholder="Cantidad a devolver"
                value={returnTokensInput}
                onChange={(e) => setReturnTokensInput(e.target.value)}
              />
              <button className="btn btn-danger" onClick={handleReturnTokens} disabled={loading}>Devolver</button>
            </div>
          </section>

          {/* Tarjeta 3: Compra de Boletos */}
          <section className="card">
            <h2>Compra de Boletos (NFTs)</h2>
            <p className="small-text">Precio por boleto: 1 TKLO</p>
            <p className="small-text">Boletos en juego: <strong>{globalTicketCounter}</strong></p>

            <div className="input-group">
              <input
                className="input-field"
                placeholder="Boletos a comprar (ej: 3)"
                value={buyTicketsInput}
                onChange={(e) => setBuyTicketsInput(e.target.value)}
              />
              <button className="btn btn-primary" onClick={handleBuyTickets} disabled={loading}>Comprar Boletos</button>
            </div>

            <div className="ticket-section">
              <h3>Tus Boletos Adquiridos (IDs):</h3>
              {userTickets.length === 0 ? (
                <p className="no-tickets-text">No tienes boletos todavía.</p>
              ) : (
                <div className="ticket-list">
                  {userTickets.map((t, idx) => (
                    <span key={idx} className="ticket-badge">🎟️ Boleto #{t}</span>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Tarjeta 4: Panel del Sorteo */}
          <section className="card">
            <h2>Panel de Sorteo y Ganadores</h2>
            <p className="small-text">El sorteo distribuye el 90\% al ganador y el 10\% de comisión de administración al propietario.</p>

            <button className="btn btn-admin" onClick={handleGenerateWinner} disabled={loading}>
              Ejecutar Sorteo (Solo Owner)
            </button>

            {winnerAddress && winnerAddress !== "0x0000000000000000000000000000000000000000" && (
              <div className="winner-info">
                <h3>Último Ganador:</h3>
                <p className="small-text"><strong>Boleto Victorioso:</strong> #{winningTicketId}</p>
                <p className="small-text"><strong>Billetera:</strong></p>
                <p className="winner-address">{winnerAddress}</p>
              </div>
            )}
          </section>
        </main>
      )}
    </div>
  );
}

export default App;