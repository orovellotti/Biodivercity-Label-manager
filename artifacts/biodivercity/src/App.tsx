import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import Login from "./pages/login";
import Dashboard from "./pages/dashboard";
import ProjectList from "./pages/projects/list";
import ProjectDetail from "./pages/projects/detail";
import ReferentialsAdmin from "./pages/admin/referentials";
import UsersAdmin from "./pages/admin/users";
import EmailTemplatesAdmin from "./pages/admin/email-templates";
import ExportsPage from "./pages/admin/exports";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000,
    },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/" component={Dashboard} />
      <Route path="/projects" component={ProjectList} />
      <Route path="/projects/:id" component={ProjectDetail} />
      <Route path="/evaluations" component={ProjectList} />
      <Route path="/referentials" component={ReferentialsAdmin} />
      <Route path="/users" component={UsersAdmin} />
      <Route path="/email-templates" component={EmailTemplatesAdmin} />
      <Route path="/exports" component={ExportsPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
