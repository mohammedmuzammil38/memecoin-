"use client"

import { useEffect, useState } from "react"
import { ethers } from 'ethers'

// Components
import Header from "./components/Header"
import List from "./components/List"
import Token from "./components/Token"
import Trade from "./components/Trade"

// ABIs & Config
import Factory from "./abis/Factory.json"
import config from "./config.json"
import images from "./images.json"

export default function Home() {
  const [provider, setProvider] = useState(null)
  const [account, setAccount] = useState(null)
  const [factory, setFactory] = useState(null)
  const [fee, setFee] = useState(0)
  const [tokens, setTokens] = useState([])
  const [token, setToken] = useState(null)
  const [showCreate, setShowCreate] = useState(false)
  const [showTrade, setShowTrade] = useState(false)

  function toggleCreate() {
    showCreate ? setShowCreate(false) : setShowCreate(true)
  }

  function toggleTrade(token) {
    setToken(token)
    showTrade ? setShowTrade(false) : setShowTrade(true)
  }

  async function loadBlockchainData() {
    console.log("🔍 Starting loadBlockchainData...");
    
    try {
      // Check if MetaMask is available
      if (typeof window.ethereum === 'undefined') {
        console.error("❌ MetaMask not detected");
        return;
      }

      console.log("✅ MetaMask detected");

      // Use MetaMask for our connection
      console.log("🔗 Creating provider...");
      const provider = new ethers.BrowserProvider(window.ethereum)
      setProvider(provider)
      console.log("✅ Provider created");

      // Get the current network
      console.log("🌐 Getting network...");
      const network = await provider.getNetwork()
      console.log("🌐 Network:", network.name, "Chain ID:", network.chainId.toString());

      // Check if we have the right network
      if (network.chainId !== 31337n) {
        console.error("❌ Wrong network! Expected Chain ID 31337, got", network.chainId.toString());
        console.log("💡 Please switch to Hardhat Local network in MetaMask");
        console.log("💡 Network details:", network);
        return;
      }
      
      console.log("✅ Correct network detected!");

      // Get accounts
      console.log("👤 Getting accounts...");
      const accounts = await provider.listAccounts()
      console.log("👤 Accounts:", accounts.length);
      if (accounts.length > 0) {
        setAccount(accounts[0].address)
        console.log("👤 Connected account:", accounts[0].address);
      } else {
        console.error("❌ No accounts connected to MetaMask");
        console.log("💡 Please connect your account in MetaMask");
        return;
      }

      // Create reference to Factory contract
      console.log("📦 Creating Factory contract...");
      const factory = new ethers.Contract(config[network.chainId.toString()].factory.address, Factory, provider)
      setFactory(factory)
      console.log("✅ Factory contract created at:", config[network.chainId.toString()].factory.address);

      // Fetch the fee
      console.log("💰 Fetching fee...");
      const fee = await factory.fee()
      setFee(fee)
      console.log("💰 Fee:", ethers.formatEther(fee), "ETH");

      // Prepare to fetch token details
      console.log("🎯 Fetching total tokens...");
      const totalTokens = await factory.totalTokens()
      console.log("🎯 Total tokens:", totalTokens.toString());
      const tokens = []

      // Only fetch tokens if there are any
      if (Number(totalTokens) > 0) {
        console.log("🔄 Fetching individual tokens...");
        // We'll get the first 6 tokens listed
        for (let i = 0; i < Math.min(Number(totalTokens), 6); i++) {
          try {
            console.log(`🔍 Fetching token ${i}...`);
            const tokenSale = await factory.getTokenSale(i)

            // We create our own object to store extra fields
            // like images
            const token = {
              token: tokenSale.token,
              name: tokenSale.name,
              creator: tokenSale.creator,
              sold: tokenSale.sold,
              raised: tokenSale.raised,
              isOpen: tokenSale.isOpen,
              image: images[i]
            }

            tokens.push(token)
            console.log(`✅ Token ${i} fetched successfully`);
          } catch (tokenError) {
            console.warn(`⚠️ Error fetching token ${i}:`, tokenError.message);
          }
        }
      } else {
        console.log("ℹ️ No tokens to fetch");
      }

      // We reverse the array so we can get the most
      // recent token listed to display first
      console.log("🔄 Reversing tokens array...");
      setTokens(tokens.reverse())
      console.log("✅ Tokens loaded:", tokens.length);
      console.log("✅ loadBlockchainData completed successfully!");
      
    } catch (error) {
      console.error("❌ Error in loadBlockchainData:", error);
      console.error("Error message:", error.message);
      console.error("Error code:", error.code);
      console.error("Error reason:", error.reason);
    }
  }

  useEffect(() => {
    loadBlockchainData()
  }, [showCreate, showTrade])

  return (
    <div className="page">
      <Header account={account} setAccount={setAccount} />

      <main>
        <div className="create">
          <button onClick={factory && account && toggleCreate} className="btn--fancy">
            {!factory ? (
              "[ contract not deployed ]"
            ) : !account ? (
              "[ please connect ]"
            ) : (
              "[ start a new token ]"
            )}
          </button>
        </div>

        <div className="listings">
          <h1>new listings</h1>

          <div className="tokens">
            {!account ? (
              <p>please connect wallet</p>
            ) : tokens.length === 0 ? (
              <p>No tokens listed</p>
            ) : (
              tokens.map((token, index) => (
                <Token
                  toggleTrade={toggleTrade}
                  token={token}
                  key={index}
                />
              ))
            )}
          </div>
        </div>

        {showCreate && (
          <List toggleCreate={toggleCreate} fee={fee} provider={provider} factory={factory} />
        )}

        {showTrade && (
          <Trade toggleTrade={toggleTrade} token={token} provider={provider} factory={factory} />
        )}
      </main>
    </div>
  );
}