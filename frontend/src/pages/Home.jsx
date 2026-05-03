import { Link } from "react-router-dom";
import Card from "../components/Card";
import { useAuth } from "../context/AuthContext";
import { ROLES } from "../utils/roles";

function Home() {
  const { isAuthenticated, user } = useAuth();
  const isCustomer = user?.role === ROLES.CUSTOMER;
  const isDesigner = user?.role === ROLES.DESIGNER;

  return (
    <div className="max-w-4xl mx-auto">
      <section className="text-center mb-12">
        <h1 className="text-4xl font-semibold tracking-tight text-gray-900">
          ZAWAYA
        </h1>
        <p className="mt-4 text-lg text-gray-600 max-w-2xl mx-auto">
          AI-assisted interior design: find matching tiles, stage furniture in
          your room, and request custom work from designers — in one place.
        </p>
        {!isAuthenticated ? (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/login"
              className="inline-flex rounded-md bg-black px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-900 transition-colors"
            >
              Log in
            </Link>
            <Link
              to="/signup"
              className="inline-flex rounded-md border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-gray-800 hover:bg-gray-50 transition-colors"
            >
              Sign up
            </Link>
          </div>
        ) : null}
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <h2 className="text-lg font-semibold text-gray-900">AI tile matching</h2>
          <p className="mt-2 text-sm text-gray-600 leading-relaxed">
            Upload a tile photo and see visually similar products from the catalog,
            ranked by match strength.
          </p>
          {isAuthenticated ? (
            <Link
              to="/tile-matching"
              className="mt-4 inline-block text-sm font-medium text-gray-900 underline underline-offset-2 hover:text-gray-600"
            >
              Open tile matching →
            </Link>
          ) : (
            <p className="mt-4 text-sm text-gray-500">Log in to use this feature.</p>
          )}
        </Card>

        <Card>
          <h2 className="text-lg font-semibold text-gray-900">Smart room ideas</h2>
          <p className="mt-2 text-sm text-gray-600 leading-relaxed">
            Upload a room image, set style and budget, and get an AI-staged look
            plus furniture picks from the catalog.
          </p>
          {isAuthenticated ? (
            <Link
              to="/furniture-suggestions"
              className="mt-4 inline-block text-sm font-medium text-gray-900 underline underline-offset-2 hover:text-gray-600"
            >
              Open room ideas →
            </Link>
          ) : (
            <p className="mt-4 text-sm text-gray-500">Log in to use this feature.</p>
          )}
        </Card>

        <Card>
          <h2 className="text-lg font-semibold text-gray-900">Make my design</h2>
          <p className="mt-2 text-sm text-gray-600 leading-relaxed">
            Customers post a brief and sketch; designers submit offers. Customers
            choose one offer to move the project forward.
          </p>
          {isAuthenticated && isCustomer ? (
            <div className="mt-4 flex flex-col gap-2">
              <Link
                to="/make-my-design/customer"
                className="text-sm font-medium text-gray-900 underline underline-offset-2 hover:text-gray-600"
              >
                Customer dashboard →
              </Link>
              <Link
                to="/make-my-design/request"
                className="text-sm font-medium text-gray-900 underline underline-offset-2 hover:text-gray-600"
              >
                New design request →
              </Link>
            </div>
          ) : isAuthenticated && isDesigner ? (
            <Link
              to="/make-my-design/designer"
              className="mt-4 inline-block text-sm font-medium text-gray-900 underline underline-offset-2 hover:text-gray-600"
            >
              Designer dashboard →
            </Link>
          ) : isAuthenticated ? (
            <p className="mt-4 text-sm text-gray-500">
              This flow is for customers and designers. Use the links in the
              header for your role.
            </p>
          ) : (
            <p className="mt-4 text-sm text-gray-500">
              Sign up as a customer or designer to use this marketplace.
            </p>
          )}
        </Card>
      </section>
    </div>
  );
}

export default Home;
