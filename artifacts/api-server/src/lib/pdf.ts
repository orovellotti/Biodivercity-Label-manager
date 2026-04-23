import PDFDocument from "pdfkit";
import QRCode from "qrcode";
import { Readable } from "stream";

const PRIMARY = "#1C9AB7";
const ORANGE = "#E8922A";
const GREEN = "#7CB342";
const DARK = "#0E1F2C";

function streamToBuffer(stream: Readable): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    stream.on("data", (c) => chunks.push(Buffer.from(c)));
    stream.on("end", () => resolve(Buffer.concat(chunks)));
    stream.on("error", reject);
  });
}

function header(doc: PDFKit.PDFDocument, title: string, subtitle?: string) {
  doc.rect(0, 0, doc.page.width, 90).fill(PRIMARY);
  doc.fillColor("white").fontSize(22).font("Helvetica-Bold").text("BiodiverCity", 50, 30);
  doc.fontSize(10).font("Helvetica").text("Association CIBI — Conseil International Biodiversité et Immobilier", 50, 58);
  doc.moveDown(3);
  doc.fillColor(DARK).fontSize(20).font("Helvetica-Bold").text(title, 50, 120);
  if (subtitle) {
    doc.fontSize(11).font("Helvetica").fillColor("#666").text(subtitle, 50, 148);
  }
  doc.moveDown(3);
  doc.y = 180;
}

function footer(doc: PDFKit.PDFDocument) {
  const y = doc.page.height - 50;
  doc.fontSize(8).fillColor("#999").font("Helvetica")
    .text("Association CIBI — biodivercity.fr — Document généré automatiquement", 50, y, { align: "center", width: doc.page.width - 100 });
}

function row(doc: PDFKit.PDFDocument, label: string, value: string) {
  const y = doc.y;
  doc.fillColor("#666").fontSize(10).font("Helvetica").text(label, 50, y, { width: 180 });
  doc.fillColor(DARK).fontSize(11).font("Helvetica-Bold").text(value, 230, y, { width: 320 });
  doc.moveDown(0.8);
}

export type ContractData = {
  reference: string;
  projectName: string;
  projectLocation?: string | null;
  projectSurface?: number | null;
  ownerName: string;
  ownerOrg?: string | null;
  amoName?: string | null;
  labelType: string;
  amountHt: number;
  vatRate: number;
  date: Date;
};

export async function generateContractPdf(data: ContractData): Promise<Buffer> {
  const doc = new PDFDocument({ size: "A4", margin: 50 });
  const stream = streamToBuffer(doc);
  header(doc, "Contrat de labellisation BiodiverCity", `Référence : ${data.reference}`);

  doc.fontSize(11).fillColor(DARK).font("Helvetica");
  doc.text(
    `Le présent contrat est conclu entre l'Association CIBI (Conseil International Biodiversité et Immobilier), ci-après désignée "le Certificateur", et :`,
    { align: "justify" },
  );
  doc.moveDown(1);

  row(doc, "Maître d'ouvrage", data.ownerName + (data.ownerOrg ? ` — ${data.ownerOrg}` : ""));
  if (data.amoName) row(doc, "AMO", data.amoName);
  row(doc, "Projet", data.projectName);
  if (data.projectLocation) row(doc, "Localisation", data.projectLocation);
  if (data.projectSurface) row(doc, "Surface (m²)", data.projectSurface.toLocaleString("fr-FR"));
  row(doc, "Type de label", data.labelType === "life" ? "BiodiverCity Life" : "BiodiverCity Construction");
  row(doc, "Date", data.date.toLocaleDateString("fr-FR"));

  doc.moveDown(1);
  doc.fontSize(13).font("Helvetica-Bold").fillColor(PRIMARY).text("Article 1 — Objet du contrat");
  doc.fontSize(10).font("Helvetica").fillColor(DARK).moveDown(0.3).text(
    `Le présent contrat a pour objet de définir les conditions dans lesquelles le Certificateur procède à l'évaluation et la labellisation BiodiverCity du projet ci-dessus désigné.`,
    { align: "justify" },
  );

  doc.moveDown(0.8);
  doc.fontSize(13).font("Helvetica-Bold").fillColor(PRIMARY).text("Article 2 — Frais de labellisation");
  doc.fontSize(10).font("Helvetica").fillColor(DARK).moveDown(0.3).text(
    `Les frais de labellisation s'élèvent à ${data.amountHt.toLocaleString("fr-FR")} € HT (TVA ${data.vatRate}%), soit ${Math.round(data.amountHt * (1 + data.vatRate / 100)).toLocaleString("fr-FR")} € TTC. Une facture sera émise à la signature du présent contrat.`,
    { align: "justify" },
  );

  doc.moveDown(0.8);
  doc.fontSize(13).font("Helvetica-Bold").fillColor(PRIMARY).text("Article 3 — Engagements du Maître d'ouvrage");
  doc.fontSize(10).font("Helvetica").fillColor(DARK).moveDown(0.3).text(
    `Le Maître d'ouvrage s'engage à fournir l'ensemble des pièces nécessaires à l'évaluation, à respecter les principes du référentiel BiodiverCity et à régler la facture dans un délai de 30 jours.`,
    { align: "justify" },
  );

  doc.moveDown(2);
  doc.fontSize(10).fillColor("#666").text("Signatures :", 50, doc.y);
  doc.moveDown(2);
  doc.fontSize(9).fillColor(DARK)
    .text("Pour le CIBI", 80, doc.y, { width: 200 })
    .text("Pour le Maître d'ouvrage", 320, doc.y - 11, { width: 200 });
  doc.moveTo(80, doc.y + 30).lineTo(260, doc.y + 30).stroke();
  doc.moveTo(320, doc.y + 30).lineTo(500, doc.y + 30).stroke();

  footer(doc);
  doc.end();
  return stream;
}

export type InvoiceData = {
  reference: string;
  projectName: string;
  ownerName: string;
  ownerOrg?: string | null;
  amountHt: number;
  vatRate: number;
  date: Date;
  dueDate: Date;
};

export async function generateInvoicePdf(data: InvoiceData): Promise<Buffer> {
  const doc = new PDFDocument({ size: "A4", margin: 50 });
  const stream = streamToBuffer(doc);
  header(doc, "Facture", `N° ${data.reference}`);

  row(doc, "Date d'émission", data.date.toLocaleDateString("fr-FR"));
  row(doc, "Date d'échéance", data.dueDate.toLocaleDateString("fr-FR"));
  row(doc, "Client", data.ownerName + (data.ownerOrg ? ` — ${data.ownerOrg}` : ""));
  row(doc, "Projet labellisé", data.projectName);

  doc.moveDown(1.5);
  const tableY = doc.y;
  doc.rect(50, tableY, doc.page.width - 100, 30).fill(PRIMARY);
  doc.fillColor("white").fontSize(11).font("Helvetica-Bold")
    .text("Désignation", 60, tableY + 10, { width: 280 })
    .text("Montant HT", 350, tableY + 10, { width: 100, align: "right" })
    .text("Total HT", 460, tableY + 10, { width: 80, align: "right" });

  doc.fillColor(DARK).font("Helvetica").fontSize(10);
  doc.text("Frais de labellisation BiodiverCity", 60, tableY + 50, { width: 280 });
  doc.text(`${data.amountHt.toLocaleString("fr-FR")} €`, 350, tableY + 50, { width: 100, align: "right" });
  doc.text(`${data.amountHt.toLocaleString("fr-FR")} €`, 460, tableY + 50, { width: 80, align: "right" });

  const tva = Math.round(data.amountHt * (data.vatRate / 100));
  const ttc = data.amountHt + tva;

  doc.moveDown(3);
  const sumX = 320;
  doc.fontSize(10).font("Helvetica").fillColor("#666");
  doc.text("Total HT", sumX, doc.y, { width: 130 });
  doc.text(`${data.amountHt.toLocaleString("fr-FR")} €`, sumX + 130, doc.y - 12, { width: 90, align: "right" });
  doc.moveDown(0.5);
  doc.text(`TVA (${data.vatRate}%)`, sumX, doc.y, { width: 130 });
  doc.text(`${tva.toLocaleString("fr-FR")} €`, sumX + 130, doc.y - 12, { width: 90, align: "right" });
  doc.moveDown(0.5);
  doc.fontSize(13).fillColor(PRIMARY).font("Helvetica-Bold");
  doc.text("Total TTC", sumX, doc.y, { width: 130 });
  doc.text(`${ttc.toLocaleString("fr-FR")} €`, sumX + 130, doc.y - 14, { width: 90, align: "right" });

  doc.moveDown(4);
  doc.fontSize(9).fillColor("#666").font("Helvetica").text(
    `Règlement par virement bancaire à 30 jours. Référence à rappeler : ${data.reference}.`,
    50, doc.y, { width: doc.page.width - 100 },
  );

  footer(doc);
  doc.end();
  return stream;
}

export async function generateCgvPdf(): Promise<Buffer> {
  const doc = new PDFDocument({ size: "A4", margin: 50 });
  const stream = streamToBuffer(doc);
  header(doc, "Conditions Générales d'Utilisation", "Label BiodiverCity®");

  const sections: Array<[string, string]> = [
    ["Article 1 — Définitions", "Le « Label » désigne le label BiodiverCity®, propriété de l'Association CIBI. Le « Bénéficiaire » désigne le maître d'ouvrage ayant souscrit au processus de labellisation."],
    ["Article 2 — Octroi du Label", "Le Label est délivré au Bénéficiaire pour le projet désigné au contrat, après évaluation par un assesseur accrédité et vérification par un auditeur indépendant."],
    ["Article 3 — Durée et renouvellement", "Le Label BiodiverCity Construction est délivré une fois pour la livraison du projet. Le Label BiodiverCity Life est renouvelable tous les 3 ans."],
    ["Article 4 — Usage du Label", "Le Bénéficiaire s'engage à n'utiliser le Label que pour le projet labellisé, en respectant la charte graphique du CIBI."],
    ["Article 5 — Suspension et retrait", "Le CIBI se réserve le droit de suspendre ou retirer le Label en cas de manquement aux engagements pris dans le cadre de la labellisation."],
    ["Article 6 — Responsabilité", "Le CIBI ne saurait être tenu responsable des conséquences résultant d'une mauvaise utilisation du Label par le Bénéficiaire."],
    ["Article 7 — Droit applicable", "Les présentes CGV sont régies par le droit français. Tout litige relèvera de la compétence des tribunaux de Paris."],
  ];

  for (const [title, body] of sections) {
    doc.fontSize(12).font("Helvetica-Bold").fillColor(PRIMARY).text(title);
    doc.fontSize(10).font("Helvetica").fillColor(DARK).moveDown(0.3).text(body, { align: "justify" });
    doc.moveDown(0.8);
  }

  footer(doc);
  doc.end();
  return stream;
}

export type CertificateData = {
  certificateCode: string;
  projectName: string;
  projectLocation?: string | null;
  ownerName: string;
  ownerOrg?: string | null;
  labelType: string;
  certifiedAt: Date;
  verifyUrl: string;
};

export async function generateCertificatePdf(data: CertificateData): Promise<Buffer> {
  const doc = new PDFDocument({ size: "A4", layout: "landscape", margin: 0 });
  const stream = streamToBuffer(doc);

  doc.rect(0, 0, doc.page.width, doc.page.height).fill("#FCFCF7");
  doc.rect(0, 0, doc.page.width, 14).fill(PRIMARY);
  doc.rect(0, doc.page.height - 14, doc.page.width, 14).fill(GREEN);

  doc.lineWidth(2).strokeColor(PRIMARY).rect(40, 40, doc.page.width - 80, doc.page.height - 80).stroke();
  doc.lineWidth(0.5).strokeColor(ORANGE).rect(50, 50, doc.page.width - 100, doc.page.height - 100).stroke();

  doc.fillColor(PRIMARY).fontSize(14).font("Helvetica-Bold")
    .text("ASSOCIATION CIBI", 0, 75, { align: "center", width: doc.page.width });
  doc.fillColor("#666").fontSize(9).font("Helvetica")
    .text("Conseil International Biodiversité et Immobilier", 0, 95, { align: "center", width: doc.page.width });

  doc.fillColor(DARK).fontSize(36).font("Helvetica-Bold")
    .text("Certificat", 0, 130, { align: "center", width: doc.page.width });
  doc.fillColor(ORANGE).fontSize(22).font("Helvetica")
    .text("BiodiverCity", 0, 175, { align: "center", width: doc.page.width });

  doc.fillColor(DARK).fontSize(13).font("Helvetica")
    .text("est délivré au projet", 0, 215, { align: "center", width: doc.page.width });

  doc.fillColor(PRIMARY).fontSize(26).font("Helvetica-Bold")
    .text(data.projectName, 0, 245, { align: "center", width: doc.page.width });

  if (data.projectLocation) {
    doc.fillColor("#666").fontSize(12).font("Helvetica")
      .text(data.projectLocation, 0, 285, { align: "center", width: doc.page.width });
  }

  doc.fillColor(DARK).fontSize(11).font("Helvetica")
    .text(`Maître d'ouvrage : ${data.ownerName}${data.ownerOrg ? ` (${data.ownerOrg})` : ""}`, 0, 320, { align: "center", width: doc.page.width });

  const labelLong = data.labelType === "life" ? "BiodiverCity Life" : "BiodiverCity Construction";
  doc.fillColor(GREEN).fontSize(13).font("Helvetica-Bold")
    .text(`Label : ${labelLong}`, 0, 345, { align: "center", width: doc.page.width });

  doc.fillColor("#666").fontSize(10).font("Helvetica")
    .text(`Délivré le ${data.certifiedAt.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}`, 0, 380, { align: "center", width: doc.page.width });

  doc.fillColor(DARK).fontSize(9).font("Courier")
    .text(`Code unique : ${data.certificateCode}`, 0, 410, { align: "center", width: doc.page.width });

  // QR code
  const qrDataUrl = await QRCode.toDataURL(data.verifyUrl, { width: 120, margin: 1 });
  const qrBuf = Buffer.from(qrDataUrl.split(",")[1], "base64");
  doc.image(qrBuf, doc.page.width / 2 - 50, 440, { width: 100, height: 100 });

  doc.fillColor("#999").fontSize(8).font("Helvetica")
    .text("Vérifier l'authenticité : " + data.verifyUrl, 0, 555, { align: "center", width: doc.page.width });

  doc.end();
  return stream;
}
