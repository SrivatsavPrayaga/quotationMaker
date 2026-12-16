import { useMemo, useState } from "react";
import { Document, Page, Text, View, Image, StyleSheet, PDFViewer } from "@react-pdf/renderer";
import "./App.css";

const TYPES = [
  { id: "estimate", label: "Estimate / Quotation" },
  { id: "invoice", label: "Invoice / Bill" },
  { id: "receipt", label: "Receipt" },
];
const money = (n) => "₹" + Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const area = (item) => item.length && item.width ? (Number(item.length) * Number(item.width)) / 144 : 0;
const lineAmount = (item) => area(item) ? area(item) * Number(item.quantity || 1) * Number(item.rate || 0) : Number(item.quantity || 1) * Number(item.rate || 0);

const pdfStyles = StyleSheet.create({
  page: { padding: 38, fontFamily: "Helvetica", fontSize: 9, color: "#1c2a2a" },
  top: { flexDirection: "row", justifyContent: "space-between", marginBottom: 24, borderBottomWidth: 2, borderBottomColor: "#d8e3d8", paddingBottom: 14 },
  brand: { fontSize: 18, fontFamily: "Helvetica-Bold", color: "#244d3b" },
  title: { fontSize: 17, fontFamily: "Helvetica-Bold", textAlign: "right", color: "#244d3b" },
  muted: { color: "#65756d", marginTop: 4 },
  pair: { flexDirection: "row", justifyContent: "space-between", marginBottom: 18 },
  section: { width: "48%" },
  heading: { fontSize: 8, color: "#65756d", marginBottom: 5, textTransform: "uppercase" },
  row: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#e5ebe5", paddingVertical: 7 },
  head: { backgroundColor: "#f0f4ef", fontFamily: "Helvetica-Bold" },
  cell: { paddingHorizontal: 3 },
  totals: { marginLeft: "auto", width: 190, marginTop: 12 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  grand: { fontFamily: "Helvetica-Bold", borderTopWidth: 1, borderTopColor: "#94a89a", paddingTop: 7, color: "#244d3b" },
  logo: { width: 54, height: 54, objectFit: "contain", marginBottom: 5 },
  note: { marginTop: 24, color: "#65756d" },
});

function Printable({ docType, company, client, items, subtotal, tax, grand, date, number, logo, receiptAmount, payment }) {
  const title = TYPES.find((x) => x.id === docType).label;
  const cols = docType === "receipt"
    ? [{ label: "Description", w: "56%" }, { label: "Area / Qty", w: "20%" }, { label: "Amount", w: "24%" }]
    : [{ label: "Item / Work", w: "31%" }, { label: "L × B (in)", w: "19%" }, { label: "Area (sq ft)", w: "15%" }, { label: "Qty", w: "9%" }, { label: "Rate", w: "12%" }, { label: "Amount", w: "14%" }];
  return <Document><Page size="A4" style={pdfStyles.page}>
    <View style={pdfStyles.top}><View>{logo ? <Image src={logo} style={pdfStyles.logo} /> : null}<Text style={pdfStyles.brand}>{company.name || "Your Company"}</Text><Text style={pdfStyles.muted}>{company.address || ""}</Text><Text style={pdfStyles.muted}>{company.phone || ""} {company.email || ""}</Text></View><View><Text style={pdfStyles.title}>{title}</Text><Text style={pdfStyles.muted}>No. {number || "—"}</Text><Text style={pdfStyles.muted}>Date: {date}</Text></View></View>
    <View style={pdfStyles.pair}><View style={pdfStyles.section}><Text style={pdfStyles.heading}>Prepared for</Text><Text>{client.name || "Client name"}</Text><Text style={pdfStyles.muted}>{client.address || ""}</Text><Text style={pdfStyles.muted}>{client.phone || ""} {client.email || ""}</Text></View><View style={pdfStyles.section}><Text style={pdfStyles.heading}>From</Text><Text>{company.name || "Company name"}</Text><Text style={pdfStyles.muted}>Payment: {payment || "—"}</Text></View></View>
    {docType === "receipt" ? <View><Text style={{ fontSize: 13, marginVertical: 14 }}>Received with thanks from {client.name || "the client"}.</Text>{items.filter((x) => x.name).map((it, i) => <View key={i} style={pdfStyles.row}><Text style={[pdfStyles.cell, { width: "56%" }]}>{it.name}</Text><Text style={[pdfStyles.cell, { width: "20%" }]}>{area(it) ? area(it).toFixed(2) + " sq ft" : it.quantity + " unit(s)"}</Text><Text style={[pdfStyles.cell, { width: "24%" }]}>{money(lineAmount(it))}</Text></View>)}<View style={pdfStyles.totals}><View style={[pdfStyles.totalRow, pdfStyles.grand]}><Text>Amount received</Text><Text>{money(receiptAmount)}</Text></View></View></View>
      : <View><View style={[pdfStyles.row, pdfStyles.head]}>{cols.map((c) => <Text key={c.label} style={[pdfStyles.cell, { width: c.w }]}>{c.label}</Text>)}</View>{items.filter((x) => x.name).map((it, i) => <View key={i} style={pdfStyles.row}><Text style={[pdfStyles.cell, { width: "31%" }]}>{it.name}</Text><Text style={[pdfStyles.cell, { width: "19%" }]}>{it.length && it.width ? it.length + " × " + it.width : "—"}</Text><Text style={[pdfStyles.cell, { width: "15%" }]}>{area(it) ? area(it).toFixed(2) : "—"}</Text><Text style={[pdfStyles.cell, { width: "9%" }]}>{it.quantity}</Text><Text style={[pdfStyles.cell, { width: "12%" }]}>{money(it.rate)}</Text><Text style={[pdfStyles.cell, { width: "14%" }]}>{money(lineAmount(it))}</Text></View>)}<View style={pdfStyles.totals}><View style={pdfStyles.totalRow}><Text>Subtotal</Text><Text>{money(subtotal)}</Text></View><View style={pdfStyles.totalRow}><Text>Tax ({tax}%)</Text><Text>{money(subtotal * tax / 100)}</Text></View><View style={[pdfStyles.totalRow, pdfStyles.grand]}><Text>Total</Text><Text>{money(grand)}</Text></View></View></View>}
    <Text style={pdfStyles.note}>{docType === "estimate" ? "Estimate only. Final amount may change after measurements and material selection." : docType === "receipt" ? "This receipt confirms payment received." : "Thank you for your business."}</Text>
  </Page></Document>;
}

const blankItem = () => ({ name: "", length: "", width: "", quantity: 1, rate: 0 });
const initialCompany = { name: "", address: "", phone: "", email: "" };
const initialClient = { name: "", address: "", phone: "", email: "" };

export default function App() {
  const [docType, setDocType] = useState("estimate");
  const [company, setCompany] = useState(initialCompany);
  const [client, setClient] = useState(initialClient);
  const [items, setItems] = useState([blankItem()]);
  const [tax, setTax] = useState(0);
  const [receiptAmount, setReceiptAmount] = useState(0);
  const [payment, setPayment] = useState("UPI");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [number, setNumber] = useState("EST-001");
  const [logo, setLogo] = useState("");
  const [roomPhoto, setRoomPhoto] = useState("");
  const [roomResult, setRoomResult] = useState("");
  const [roomStyle, setRoomStyle] = useState("Warm modern");
  const [roomNotes, setRoomNotes] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState("");
  const [tab, setTab] = useState("document");
  const subtotal = useMemo(() => items.reduce((s, it) => s + lineAmount(it), 0), [items]);
  const grand = subtotal + subtotal * Number(tax || 0) / 100;
  const totalArea = items.reduce((s, it) => s + area(it) * Number(it.quantity || 1), 0);
  const endpoint = import.meta.env.VITE_ROOM_AI_ENDPOINT || "";

  function patchItem(index, field, value) {
    setItems((prev) => prev.map((it, i) => i === index ? { ...it, [field]: ["length", "width", "quantity", "rate"].includes(field) ? value : value } : it));
  }
  function onDocumentChange(type) {
    setDocType(type);
    setTax(type === "invoice" ? 18 : 0);
    setNumber(type === "invoice" ? "INV-001" : type === "receipt" ? "REC-001" : "EST-001");
  }
  function uploadImage(file, setter) {
    if (!file || !file.type.startsWith("image/")) return;
    if (setter === setRoomPhoto && file.size > 8 * 1024 * 1024) {
      setAiError("Please choose a room photo smaller than 8 MB.");
      return;
    }
    if (setter === setRoomPhoto && "createImageBitmap" in window) {
      createImageBitmap(file).then((bitmap) => {
        const scale = Math.min(1, 512 / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(bitmap.width * scale);
        canvas.height = Math.round(bitmap.height * scale);
        canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        bitmap.close();
        setter(canvas.toDataURL("image/jpeg", 0.86));
      }).catch(() => setAiError("That photo could not be opened. Try a JPG, PNG, or WebP image."));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setter(reader.result);
    reader.readAsDataURL(file);
  }
  async function designRoom() {
    if (!endpoint) { setAiError("Add VITE_ROOM_AI_ENDPOINT to connect the private image-generation Worker. See README for setup."); return; }
    if (!roomPhoto) { setAiError("Upload a room photo first."); return; }
    setAiBusy(true); setAiError(""); setRoomResult("");
    try {
      const response = await fetch(endpoint.replace(/\/$/, "") + "/design", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image: roomPhoto, style: roomStyle, notes: roomNotes }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The design service could not create an image.");
      setRoomResult(data.image);
    } catch (e) { setAiError(e.message || "Could not reach the design service."); }
    finally { setAiBusy(false); }
  }

  return <div className="shell">
    <header className="topbar"><div className="brand-mark">M<span>•</span></div><div><strong>Measure & Make</strong><small>Interior work, beautifully itemised</small></div><span className="top-pill">LOCAL-FIRST WORKSPACE</span></header>
    <div className="workspace">
      <aside className="sidebar"><span className="eyebrow">WORKSPACE</span><button className={tab === "document" ? "nav active" : "nav"} onClick={() => setTab("document")}>▤ <span>Documents</span></button><button className={tab === "room" ? "nav active" : "nav"} onClick={() => setTab("room")}>✳ <span>Room studio</span><em>NEW</em></button><div className="side-note"><b>Quick measure</b><p>Length × width in inches ÷ 144 = square feet</p></div><div className="side-bottom">Made for thoughtful spaces<br/><b>and clear estimates.</b></div></aside>
      <main className="main">
        {tab === "document" ? <><div className="page-heading"><div><span className="eyebrow">PAPERWORK, WITHOUT THE BUSYWORK</span><h1>Build a document</h1><p>One clean workspace for your client, measurements, and totals.</p></div><label className="logo-upload">＋ Add logo<input type="file" accept="image/*" onChange={(e) => uploadImage(e.target.files?.[0], setLogo)} /></label></div>
          <div className="template-row">{TYPES.map((t, i) => <button key={t.id} className={"template " + (docType === t.id ? "selected" : "")} onClick={() => onDocumentChange(t.id)}><span className="template-icon">{["◫", "▤", "✓"][i]}</span><span><b>{t.label}</b><small>{["Plan the work and price", "Issue a payment request", "Confirm payment received"][i]}</small></span><span className="radio">{docType === t.id ? "●" : "○"}</span></button>)}</div>
          <div className="editor-grid"><section className="editor">
            <div className="card"><div className="card-head"><span className="step">01</span><div><h2>Document details</h2><p>Give this {docType === "estimate" ? "estimate" : docType === "invoice" ? "invoice" : "receipt"} an identity.</p></div></div><div className="fields three"><label>Document number<input value={number} onChange={(e) => setNumber(e.target.value)} /></label><label>Date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>{docType !== "receipt" ? <label>Tax / GST %<input type="number" min="0" value={tax} onChange={(e) => setTax(e.target.value)} /></label> : <label>Payment method<select value={payment} onChange={(e) => setPayment(e.target.value)}>{["UPI", "Cash", "Bank transfer", "Card", "Cheque", "Other"].map((x) => <option key={x}>{x}</option>)}</select></label>}</div>{docType === "receipt" && <label className="receipt-amount">Amount received<input type="number" min="0" value={receiptAmount} onChange={(e) => setReceiptAmount(e.target.value)} /></label>}</div>
            <div className="card"><div className="card-head"><span className="step">02</span><div><h2>People</h2><p>Who is sending and receiving this document?</p></div></div><div className="people-grid"><div><h3>Your business</h3>{[["name","Business name"],["address","Address"],["phone","Phone"],["email","Email"]].map(([k,p]) => <input key={k} placeholder={p} value={company[k]} onChange={(e) => setCompany({...company,[k]:e.target.value})} />)}</div><div><h3>Your client</h3>{[["name","Client name"],["address","Address"],["phone","Phone"],["email","Email"]].map(([k,p]) => <input key={k} placeholder={p} value={client[k]} onChange={(e) => setClient({...client,[k]:e.target.value})} />)}</div></div></div>
            <div className="card"><div className="card-head row-head"><span className="step">03</span><div><h2>{docType === "receipt" ? "Payment details" : "Work & measurements"}</h2><p>Enter dimensions in inches. Area updates into square feet.</p></div><button className="add-line" onClick={() => setItems([...items, blankItem()])}>＋ Add line</button></div><div className="line-list">{items.map((it, i) => <div className="line-item" key={i}><div className="line-title"><span>{String(i + 1).padStart(2, "0")}</span><input placeholder="Room or work item" value={it.name} onChange={(e) => patchItem(i,"name",e.target.value)} /><button className="remove" onClick={() => setItems(items.length > 1 ? items.filter((_,j) => j !== i) : [blankItem()])}>×</button></div><div className="measure-grid"><label>Length (in)<input type="number" min="0" value={it.length} placeholder="0" onChange={(e) => patchItem(i,"length",e.target.value)} /></label><label>Width (in)<input type="number" min="0" value={it.width} placeholder="0" onChange={(e) => patchItem(i,"width",e.target.value)} /></label><div className="area-box"><small>AREA</small><b>{area(it).toFixed(2)} <small>sq ft</small></b></div><label>Qty<input type="number" min="1" value={it.quantity} onChange={(e) => patchItem(i,"quantity",e.target.value)} /></label><label>Rate / sq ft<input type="number" min="0" value={it.rate} onChange={(e) => patchItem(i,"rate",e.target.value)} /></label><div className="line-total"><small>LINE TOTAL</small><b>{money(lineAmount(it))}</b></div></div></div>)}</div><div className="area-summary"><span>Total measured area</span><b>{totalArea.toFixed(2)} sq ft</b><small>1 sq ft = 144 sq in</small></div></div>
            <div className="totals-card"><div><span>Subtotal</span><b>{money(subtotal)}</b></div><div><span>Tax / GST ({tax}%)</span><b>{money(subtotal * tax / 100)}</b></div><div className="grand-total"><span>{docType === "receipt" ? "Document total" : "Grand total"}</span><b>{money(grand)}</b></div></div>
          </section><section className="preview-card"><div className="preview-head"><div><span className="eyebrow">LIVE PREVIEW</span><h2>{TYPES.find((x) => x.id === docType).label}</h2></div><span className="live-dot">● LIVE</span></div><div className="pdf-frame"><PDFViewer key={docType} showToolbar style={{ width: "100%", height: "100%", border: 0 }}><Printable docType={docType} company={company} client={client} items={items} subtotal={subtotal} tax={tax} grand={grand} date={date} number={number} logo={logo} receiptAmount={receiptAmount} payment={payment} /></PDFViewer></div><p className="preview-foot">Your document preview updates as you type.</p></section></div></> :
          <><div className="page-heading"><div><span className="eyebrow">A LITTLE MORE IMAGINATION</span><h1>Room studio</h1><p>Upload a room photo, choose a direction, and explore a generated concept.</p></div><span className="studio-badge">✳ AI CONCEPTS</span></div><div className="studio-grid"><section className="card studio-controls"><div className="card-head"><span className="step">01</span><div><h2>Start with a photo</h2><p>Choose a clear photo of the space you'd like to restyle.</p></div></div><label className="photo-drop">{roomPhoto ? <img src={roomPhoto} alt="Uploaded room" /> : <><span>＋</span><b>Upload a room photo</b><small>JPG, PNG or WebP · up to 8 MB</small><small>Photo stays in the browser until you generate.</small></>}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => uploadImage(e.target.files?.[0], setRoomPhoto)} /></label><label className="block-label">Choose a style<select value={roomStyle} onChange={(e) => setRoomStyle(e.target.value)}>{["Warm modern","Scandinavian","Japandi","Earthy minimal","Contemporary luxury","Mid-century modern","Coastal calm","Industrial loft","Traditional Indian"].map((x) => <option key={x}>{x}</option>)}</select></label><label className="block-label">What should the design focus on?<textarea value={roomNotes} onChange={(e) => setRoomNotes(e.target.value)} placeholder="For example: keep the sofa, add warm oak and softer lighting…" /></label><button className="generate" disabled={aiBusy} onClick={designRoom}>{aiBusy ? "Creating your concept…" : "✳ Generate room concept"}</button>{aiError && <div className="error-note">{aiError}</div>}<p className="privacy-note">AI concepts are visual inspiration. Generated images can change room geometry and are not construction drawings.</p></section><section className="card concept-card"><div className="card-head"><span className="step">02</span><div><h2>Your design direction</h2><p>Compare your photo with the new idea.</p></div></div>{roomResult ? <div className="comparison"><div><span>ORIGINAL</span><img src={roomPhoto} alt="Original room" /></div><div><span>{roomStyle.toUpperCase()}</span><img src={roomResult.startsWith("data:") ? roomResult : "data:image/png;base64," + roomResult} alt="AI generated room concept" /></div></div> : roomPhoto ? <div className="concept-placeholder"><img src={roomPhoto} alt="Room preview" /><div><span>✳</span><b>Your room, reimagined</b><small>Choose a style and generate a first concept.</small></div></div> : <div className="concept-empty"><div className="empty-art">⌂<span>✳</span></div><b>Your next room idea starts here</b><small>Upload a photo to see it in this space.</small></div>}</section></div></>}
      </main>
    </div>
  </div>;
}
