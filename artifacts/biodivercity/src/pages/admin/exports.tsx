import { Layout } from "@/components/layout";
import { Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { apiExtra } from "@/lib/api-extra";
import { Download, FileSpreadsheet, FileText } from "lucide-react";

export default function ExportsPage() {
  return (
    <Layout>
      <div className="mb-6">
        <h1 className="text-3xl font-bold font-display flex items-center gap-3">
          <Download className="h-8 w-8 text-primary" /> Exports
        </h1>
        <p className="text-muted-foreground mt-1">Téléchargez les données de la plateforme pour vos analyses externes.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5 text-primary" /> Projets — CSV</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Liste de tous les projets avec leur statut, équipe, contrat et paiement. Format universel compatible Excel, Numbers, LibreOffice, etc.
            </p>
            <a href={apiExtra.exportCsvUrl()} data-testid="btn-export-csv">
              <Button className="w-full"><Download className="h-4 w-4 mr-2" /> Télécharger projets.csv</Button>
            </a>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><FileSpreadsheet className="h-5 w-5 text-primary" /> Tableur complet — XLSX</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Classeur Excel multi-feuilles : projets et paiements, avec mise en forme et en-têtes colorés.
            </p>
            <a href={apiExtra.exportXlsxUrl()} data-testid="btn-export-xlsx">
              <Button className="w-full"><Download className="h-4 w-4 mr-2" /> Télécharger biodivercity-export.xlsx</Button>
            </a>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
