import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#818cf8";

const ABI = [
  { name: "createBadge", type: "function", stateMutability: "nonpayable", inputs: [{ name: "name", type: "string" }, { name: "description", type: "string" }, { name: "imageUri", type: "string" }], outputs: [{ type: "uint256" }] },
  { name: "issueBadge", type: "function", stateMutability: "nonpayable", inputs: [{ name: "badgeId", type: "uint256" }, { name: "to", type: "address" }], outputs: [] },
  { name: "getBadge", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "name", type: "string" }, { name: "description", type: "string" }, { name: "imageUri", type: "string" }, { name: "totalIssued", type: "uint256" }, { name: "active", type: "bool" }] }] },
  { name: "getUserBadge", type: "function", stateMutability: "view", inputs: [{ name: "holder", type: "address" }, { name: "badgeId", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "holder", type: "address" }, { name: "badgeId", type: "uint256" }, { name: "issuedAt", type: "uint256" }] }] },
  { name: "getMyBadges", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "getBadgesFor", type: "function", stateMutability: "view", inputs: [{ name: "addr", type: "address" }], outputs: [{ type: "uint256[]" }] },
  { name: "admin", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "address" }] },
  { name: "totalBadges", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#080b14", color: "#e2e8f0", fontFamily: "Inter,sans-serif", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 700, color: ACCENT },
  tabs: { display: "flex", gap: 8, marginBottom: 24 },
  tab: (a: boolean) => ({ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", background: a ? ACCENT : "#1e2533", color: a ? "#000" : "#94a3b8", fontWeight: 600 }),
  card: { background: "#111827", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #1e2533" },
  label: { display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 },
  input: { width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 },
  btn: { background: ACCENT, color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14, marginRight: 8 },
};

type Badge = { name: string; description: string; imageUri: string; totalIssued: bigint; active: boolean };

function BadgeCard({ id, showIssue, isAdmin }: { id: bigint; showIssue?: boolean; isAdmin?: boolean }) {
  const [recipient, setRecipient] = useState("");
  const { data } = useReadContract({ address: ADDR, abi: ABI, functionName: "getBadge", args: [id] });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash });
  if (!data) return null;
  const badge = data as Badge;
  return (
    <div style={s.card}>
      <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
        {badge.imageUri ? <img src={badge.imageUri} style={{ width: 56, height: 56, borderRadius: 8, objectFit: "cover" as const }} alt="" onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} /> :
          <div style={{ width: 56, height: 56, borderRadius: 8, background: ACCENT + "33", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28 }}>🎖️</div>}
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, marginBottom: 4 }}>{badge.name}</div>
          <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>{badge.description}</div>
          <div style={{ fontSize: 12, color: "#64748b" }}>Issued {badge.totalIssued.toString()} times</div>
          {showIssue && isAdmin && badge.active && (
            <div style={{ marginTop: 10, display: "flex", gap: 8 }}>
              <input style={{ ...s.input, marginBottom: 0, flex: 1 }} value={recipient} onChange={e => setRecipient(e.target.value)} placeholder="Recipient 0x..." />
              <button style={{ ...s.btn, opacity: isPending || isLoading ? 0.6 : 1, whiteSpace: "nowrap" as const }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "issueBadge", args: [id, recipient as `0x${string}`] })} disabled={isPending || isLoading}>
                Issue
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const { isConnected, address } = useAccount();
  const [tab, setTab] = useState<"my" | "all" | "issue" | "create" | "lookup">("my");
  const [form, setForm] = useState({ name: "", description: "", imageUri: "" });
  const [lookupAddr, setLookupAddr] = useState("");
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: myBadges } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyBadges" });
  const { data: lookupBadges } = useReadContract({ address: ADDR, abi: ABI, functionName: "getBadgesFor", args: [lookupAddr as `0x${string}`] });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalBadges" });
  const { data: adminAddr } = useReadContract({ address: ADDR, abi: ABI, functionName: "admin" });
  const isAdmin = address?.toLowerCase() === (adminAddr as string)?.toLowerCase();
  const allIds = Array.from({ length: Number(total ?? 0) }, (_, i) => BigInt(i));

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>🎖️ SkillBadge</div><div style={{ fontSize: 13, color: "#64748b" }}>Verifiable skill badges • {total?.toString() ?? 0} badge types</div></div>
        <ConnectButton />
      </div>
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to view your badges</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "my")} onClick={() => setTab("my")}>My Badges</button>
            <button style={s.tab(tab === "all")} onClick={() => setTab("all")}>All Badges</button>
            <button style={s.tab(tab === "lookup")} onClick={() => setTab("lookup")}>Lookup</button>
            {isAdmin && <button style={s.tab(tab === "issue")} onClick={() => setTab("issue")}>Issue</button>}
            {isAdmin && <button style={s.tab(tab === "create")} onClick={() => setTab("create")}>Create</button>}
          </div>
          {tab === "my" && <div>{(myBadges as bigint[])?.length ? (myBadges as bigint[]).map(id => <BadgeCard key={id.toString()} id={id} />) : <div style={{ color: "#64748b", padding: 20 }}>No badges yet</div>}</div>}
          {tab === "all" && <div>{allIds.map(id => <BadgeCard key={id.toString()} id={id} />)}</div>}
          {tab === "issue" && isAdmin && <div>{allIds.map(id => <BadgeCard key={id.toString()} id={id} showIssue isAdmin={isAdmin} />)}</div>}
          {tab === "lookup" && (
            <div>
              <div style={{ ...s.card, marginBottom: 16 }}>
                <label style={s.label}>Lookup by Address</label>
                <input style={{ ...s.input, marginBottom: 0 }} value={lookupAddr} onChange={e => setLookupAddr(e.target.value)} placeholder="0x..." />
              </div>
              {lookupAddr.startsWith("0x") && lookupAddr.length === 42 && (lookupBadges as bigint[])?.map(id => <BadgeCard key={id.toString()} id={id} />)}
            </div>
          )}
          {tab === "create" && isAdmin && (
            <div style={s.card}>
              <div style={{ fontWeight: 700, marginBottom: 16 }}>Create New Badge Type</div>
              <label style={s.label}>Badge Name</label>
              <input style={s.input} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Solidity Expert" />
              <label style={s.label}>Description</label>
              <input style={s.input} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Awarded for mastery of Solidity" />
              <label style={s.label}>Image URL (optional)</label>
              <input style={s.input} value={form.imageUri} onChange={e => setForm({ ...form, imageUri: e.target.value })} placeholder="https://..." />
              <button style={{ ...s.btn, opacity: (isPending || confirming) ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "createBadge", args: [form.name, form.description, form.imageUri] })} disabled={isPending || confirming}>
                {isPending || confirming ? "Creating..." : "Create Badge 🎖️"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
