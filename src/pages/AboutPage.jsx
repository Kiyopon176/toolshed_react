import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export default function AboutPage() {
  useDocumentTitle('About');
  return (
    <div className="container narrow prose">
      <h1>About ToolShed</h1>
      <p className="lead">
        Most power tools are used for about 13 minutes in their whole life. ToolShed lets neighbours share them: you rent a tool
        for exactly the days your project needs it.
      </p>

      <h2>How the pieces fit together</h2>
      <ul className="feature-list">
        <li>
          <strong>Tools</strong> are listed by neighbours across six districts. Search, filter and sort happen on the server.
        </li>
        <li>
          <strong>Projects</strong> are your home jobs, each with a timeline and a tool budget. You can create, edit and delete them.
        </li>
        <li>
          <strong>Rentals</strong> connect a tool to a project. Each booking checks that the dates are free, applies the long-rental
          discount (−10% from 3 days, −20% from 7) and makes sure the project stays within its budget. Late returns add a fee.
        </li>
        <li>
          <strong>Saved tools</strong> keep a personal shortlist with notes. Guests save them on the device; your account keeps them across devices.
        </li>
      </ul>

      <h2>Works offline</h2>
      <p>
        ToolShed is an installable Progressive Web App. Pages and tools you already opened stay available without a connection.
        See <Link to="/offline">what works offline</Link>.
      </p>

      <h2>Built with</h2>
      <p>React 18, React Router 6, Firebase Authentication, Cloud Firestore, Vite and Workbox (vite-plugin-pwa).</p>

      <p>
        <Link to="/tools" className="btn btn--primary">
          Start browsing
        </Link>
      </p>
    </div>
  );
}
