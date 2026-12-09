import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import AdminRoute from "./components/AdminRoute";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import AuthRlsTest from "./pages/AuthRlsTest";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import AdminLaptops from "./pages/AdminLaptops";
import AdminLaptopDetails from "./pages/AdminLaptopDetails";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/laptops" component={Home} />
      <Route path="/category/:category" component={Home} />
      <Route path="/laptop/:id" component={Home} />
      <Route path="/compare" component={Home} />
      <Route path="/about" component={Home} />
      <Route path="/__auth-rls-test" component={AuthRlsTest} />
      <Route path="/admin/login" component={AdminLogin} />
      <Route path="/admin/laptops/new">
        <AdminRoute>
          <AdminLaptopDetails />
        </AdminRoute>
      </Route>
      <Route path="/admin/laptops/:id">
        <AdminRoute>
          <AdminLaptopDetails />
        </AdminRoute>
      </Route>
      <Route path="/admin/laptops">
        <AdminRoute>
          <AdminLaptops />
        </AdminRoute>
      </Route>
      <Route path="/admin">
        <AdminRoute>
          <AdminDashboard />
        </AdminRoute>
      </Route>
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
