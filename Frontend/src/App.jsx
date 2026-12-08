import { Navigate, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import Planner from "./pages/Planner";
import Schedule from "./pages/Schedule";
import Compare from "./pages/Compare";
import Progress from "./pages/Progress";
import Shared from "./pages/Shared";
import CourseCatalog from "./pages/CourseCatalog";
import Overview from "./pages/Overview";
import About from "./pages/About";
import Blog from "./pages/Blog";
import ProjectFiles from "./pages/ProjectFiles";
import "./App.css";
import Account from "./pages/Account";

export default function App({ loadError, catalogError }) {
  return (
    <div className="app">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <Navbar />
      <main id="main-content" className="main-content">
        {loadError && (
          <p className="callout callout-danger" role="alert">
            The class schedule could not be loaded, so sections are
            unavailable. Showing catalog courses only.
          </p>
        )}
        {catalogError && (
          <p className="callout callout-danger" role="alert">
            The course catalog could not be loaded, so descriptions,
            prerequisites and major requirements are unavailable. Showing
            this term’s class schedule only.
          </p>
        )}
        <Routes>
          <Route path="/" element={<Planner />} />
          <Route path="/schedule" element={<Schedule />} />
          <Route path="/compare" element={<Compare />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/shared" element={<Shared />} />
          <Route path="/catalog" element={<CourseCatalog />} />
          <Route path="/overview" element={<Overview />} />
          <Route path="/about" element={<About />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/files" element={<ProjectFiles />} />
          <Route path="*" element={<Navigate to="/" replace />} />
          <Route path="/account" element={<Account />} />
        </Routes>
      </main>
    </div>
  );
}
