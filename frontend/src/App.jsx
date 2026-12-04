
import { useEffect, useState } from "react";
import axios from "axios";
import Login from "./components/login";
import PortDropdown from "./components/PortDropdown";
import "./App.css";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from "recharts";

const API = "http://127.0.0.1:8000";

const formatMoney = (value) =>
  `$${Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const statusClass = (status) =>
  `status-pill status-${String(status || "pending")
    .toLowerCase()
    .replaceAll(" ", "-")}`;

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [activeView, setActiveView] = useState("routes");

  // Route analysis fields
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [cargoType, setCargoType] = useState("General Cargo (Container)");
  const [otherCargoNote, setOtherCargoNote] = useState("");
  const [containers, setContainers] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Quotations
  const [quotations, setQuotations] = useState([]);
  const [quotationLoading, setQuotationLoading] = useState(false);
  const [quotationError, setQuotationError] = useState("");
  const [requestNote, setRequestNote] = useState("");
  const [creatingQuotation, setCreatingQuotation] = useState(false);
  const [quotationMessage, setQuotationMessage] = useState("");
  const [selectedQuotation, setSelectedQuotation] = useState(null);
  const [finalFreight, setFinalFreight] = useState("");
  const [additionalCharges, setAdditionalCharges] = useState("0");
  const [brokerNote, setBrokerNote] = useState("");
  const [sendingQuotation, setSendingQuotation] = useState(false);

  // Admin / Broker role
  const isAdmin =
    currentUser &&
    ["Admin", "Broker", "Freight Broker"].includes(currentUser.role);

  // Load quotations
  const loadQuotations = async () => {
    if (!currentUser) return;

    setQuotationLoading(true);
    setQuotationError("");

    try {
      const params = isAdmin
        ? {}
        : { customer_email: currentUser.email };

      const response = await axios.get(
        `${API}/api/quotations`,
        { params, timeout: 10000 }
      );

      console.log("Quotation API Response:", response.data);

      let quotationData = [];

      if (Array.isArray(response.data)) {
        quotationData = response.data;
      } else if (Array.isArray(response.data?.quotations)) {
        quotationData = response.data.quotations;
      } else {
        throw new Error("Invalid quotation API response format.");
      }

      setQuotations(quotationData);
    } catch (err) {
      console.error("Quotation API Error:", err);

      if (err.response) {
        console.error("API Status:", err.response.status);
        console.error("API Response:", err.response.data);
      } else if (err.request) {
        console.error("No response received from backend:", err.request);
      }

      setQuotationError(
        err.response?.data?.detail ||
          err.message ||
          "Unable to load quotations. Please check that the quotation API is running."
      );
    } finally {
      setQuotationLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser && activeView !== "routes") {
      loadQuotations();
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser, activeView]);

  // Analyze shipping route
  const analyzeRoute = async (e) => {
    e.preventDefault();

    setLoading(true);
    setResult(null);
    setError("");
    setQuotationMessage("");

    try {
      const response = await axios.post(
        `${API}/api/routes/analyze`,
        {
          origin,
          destination,
          cargo_type: cargoType,
          containers: Number(containers),
        }
      );

      console.log("Complete Route Analysis Response:", response.data);

      setResult(response.data);
    } catch (err) {
      console.error("Route Analysis Error:", err);

      setError(
        err.response?.data?.detail ||
          "Unable to analyze route. Please check your backend."
      );
    } finally {
      setLoading(false);
    }
  };

  // Customer creates quotation request
  const createQuotation = async () => {
    if (!result || result.status !== "success") return;

    setCreatingQuotation(true);
    setQuotationMessage("");
    setError("");

    try {
      const payload = {
        customer_name: currentUser.name,
        customer_email: currentUser.email,
        origin: result.origin || origin,
        destination: result.destination || destination,
        cargo_type: cargoType,
        containers: Number(containers),
        route_id: result.route_id || result.recommended_route,
        transit_days: Number(
          result.transit_time_days || result.transit_days || 0
        ),
        distance_nm: Number(result.distance_nm || 0),
        base_freight_usd: Number(result.base_freight_usd || 0),

          // Send Pricing Agent results
          pricing_analysis: result.pricing_analysis || {},

          // Send Margin Agent results
          margin_analysis: result.margin_analysis || {},

          request_note: requestNote.trim(),
      };

      await axios.post(`${API}/api/quotations`, payload);

      setQuotationMessage(
        "Your quotation request has been submitted successfully."
      );

      setRequestNote("");
      setActiveView("quotations");

      await loadQuotations();
    } catch (err) {
      console.error("Create Quotation Error:", err);

      setError(
        err.response?.data?.detail ||
          "Unable to create quotation. Please verify the quotation API."
      );
    } finally {
      setCreatingQuotation(false);
    }
  };

  // Admin reviews quotation request
  const reviewQuotation = async (id) => {
    try {
      await axios.patch(`${API}/api/quotations/${id}/review`);
      await loadQuotations();
    } catch (err) {
      console.error("Review Quotation Error:", err);

      setQuotationError(
        err.response?.data?.detail ||
          "Unable to review this request."
      );
    }
  };

  // Open final quotation form
  const openSendForm = (quotation) => {
    setSelectedQuotation(quotation);
    setFinalFreight(String(quotation.base_freight_usd ?? ""));
    setAdditionalCharges("0");
    setBrokerNote("");
  };

  // Admin sends final quotation
  const sendFinalQuotation = async (e) => {
    e.preventDefault();

    if (!selectedQuotation) return;

    setSendingQuotation(true);

    try {
      await axios.patch(
        `${API}/api/quotations/${selectedQuotation.quotation_id}/send`,
        {
          final_freight_usd: Number(finalFreight),
          additional_charges: Number(additionalCharges || 0),
          broker_note: brokerNote.trim(),
        }
      );

      setSelectedQuotation(null);
      setQuotationMessage("Final quotation sent to the customer.");

      await loadQuotations();
    } catch (err) {
      console.error("Send Quotation Error:", err);

      setQuotationError(
        err.response?.data?.detail ||
          "Unable to send the final quotation."
      );
    } finally {
      setSendingQuotation(false);
    }
  };

  // Customer accepts or rejects quotation
  const customerResponse = async (quotation, action) => {
    try {
      setQuotationError("");
      setQuotationMessage("");

      await axios.patch(
        `${API}/api/quotations/${quotation.quotation_id}/response`,
        { action }
      );

      setQuotationMessage(
        action === "accept"
          ? "Quotation accepted successfully."
          : "Quotation rejected successfully."
      );

      await loadQuotations();
    } catch (err) {
      console.error("Customer Response Error:", err);

      setQuotationError(
        err.response?.data?.detail ||
          "Unable to update your response."
      );
    }
  };

  // Admin updates shipment status
  const updateShipment = async (quotation, status) => {
    try {
      await axios.patch(
        `${API}/api/quotations/${quotation.quotation_id}/shipment`,
        { status }
      );

      setQuotationMessage(`Shipment status updated to ${status}.`);

      await loadQuotations();
    } catch (err) {
      console.error("Shipment Update Error:", err);

      setQuotationError(
        err.response?.data?.detail ||
          "Unable to update shipment status."
      );
    }
  };

  // Logout
  const logout = () => {
    setCurrentUser(null);
    setActiveView("routes");
    setOrigin("");
    setDestination("");
    setCargoType("General Cargo (Container)");
    setOtherCargoNote("");
    setContainers(1);
    setResult(null);
    setError("");
    setQuotations([]);
    setQuotationError("");
    setQuotationMessage("");
    setSelectedQuotation(null);
  };

  // Login page
  if (!currentUser) {
    return (
      <Login
        onLogin={(user) => {
          setCurrentUser(user);

          setActiveView(
            ["Admin", "Broker", "Freight Broker"].includes(user.role)
              ? "dashboard"
              : "routes"
          );
        }}
      />
    );
  }

  // Shared route analysis form
  const routeForm = (
    <section className="form-card">
      <h2>
        {isAdmin
          ? "Route Intelligence & Analysis"
          : "Get Your Shipping Route"}
      </h2>

      <p className="subtitle">
        Enter your shipment details to analyze available routes.
      </p>

      <form onSubmit={analyzeRoute}>
        <div className="form-row">
          <PortDropdown
            label="Origin Port"
            value={origin}
            onChange={setOrigin}
          />

          <PortDropdown
            label="Destination Port"
            value={destination}
            onChange={setDestination}
          />
        </div>

        <div className="field">
          <label>Cargo Type</label>

          <select
            value={cargoType}
            onChange={(e) => {
              setCargoType(e.target.value);

              if (e.target.value !== "Other") {
                setOtherCargoNote("");
              }
            }}
          >
            <option>General Cargo (Container)</option>
            <option>Refrigerated (Reefer)</option>
            <option>Hazardous / Dangerous Goods</option>
            <option>Bulk (Dry)</option>
            <option>Liquid / Tanker</option>
            <option>Other</option>
          </select>
        </div>

        {cargoType === "Other" && (
          <div className="field">
            <label>Specify Cargo (Optional)</label>

            <input
              value={otherCargoNote}
              onChange={(e) => setOtherCargoNote(e.target.value)}
              placeholder="Enter cargo details..."
            />
          </div>
        )}

        <div className="field">
          <label>Number of Containers</label>

          <input
            type="number"
            min="1"
            value={containers}
            onChange={(e) => setContainers(e.target.value)}
            required
          />
        </div>

        <button type="submit" disabled={loading}>
          {loading
            ? "Analyzing..."
            : isAdmin
              ? "Analyze & Compare Routes"
              : "Analyze Route"}
        </button>
      </form>
    </section>
  );

  // Route analysis results
  const routeResults = result && (
    <section className="result-card">
      {result.status === "success" ? (
        <>
          <h2>Route Analysis Result</h2>

          {/* Recommended route */}
          <div className="recommended-route">
            <p className="report-label">Recommended Route</p>
            <h3>{result.recommended_route}</h3>

            <p>
              {result.reason ||
                "Recommended based on transit, distance and transshipment scores."}
            </p>
          </div>

          {/* Route scores */}
          <div className="score-grid">
            <div className="score-card">
              <h2>{result.route_score}</h2>
              <p>Overall Score / 100</p>
            </div>

            <div className="score-card">
              <h2>{result.transit_score}</h2>
              <p>Transit Score</p>
            </div>

            <div className="score-card">
              <h2>{result.distance_score}</h2>
              <p>Distance Score</p>
            </div>

            <div className="score-card">
              <h2>{result.transshipment_score}</h2>
              <p>Transshipment Score</p>
            </div>
          </div>

          {/* Recommended route details */}
          <h3 className="section-heading">
            Recommended Route Details
          </h3>

          <div className="details-grid">
            <div className="detail-item">
              <span>Origin</span>
              <strong>{result.origin}</strong>
            </div>

            <div className="detail-item">
              <span>Destination</span>
              <strong>{result.destination}</strong>
            </div>

            <div className="detail-item">
              <span>Transit Time</span>
              <strong>
                {result.transit_time_days ?? result.transit_days} days
              </strong>
            </div>

            <div className="detail-item">
              <span>Distance</span>
              <strong>{result.distance_nm} nautical miles</strong>
            </div>

            <div className="detail-item">
              <span>Transshipments</span>
              <strong>{result.transshipments}</strong>
            </div>

            <div className="detail-item">
              <span>Route Type</span>
              <strong>{result.route_type}</strong>
            </div>

            {/* Base freight is visible only to broker/admin */}
            {isAdmin && (
              <div className="detail-item">
                <span>Base Freight</span>
                <strong>{formatMoney(result.base_freight_usd)}</strong>
              </div>
            )}
          </div>

          {/* PRICING AGENT AND MARGIN AGENT */}
          {result.pricing_analysis && result.margin_analysis && (
            <section className="pricing-analysis-panel">

              {isAdmin ? (
                <>
                  {/* BROKER / ADMIN VIEW */}
                  <h3 className="section-heading">
                    AI Freight Pricing Analysis
                  </h3>

                  <p className="subtitle">
                    Internal pricing and profit calculations for the
                    recommended route.
                  </p>

                  {/* Pricing Agent */}
                  <div className="agent-result-section">
                    <h3>Pricing Agent</h3>

                    <div className="pricing-grid">

                      <div className="pricing-item">
                        <span>Base Freight</span>
                        <strong>
                          {formatMoney(result.base_freight_usd)}
                        </strong>
                      </div>

                      <div className="pricing-item">
                        <span>Fuel Surcharge</span>
                        <strong>
                          {formatMoney(
                            result.pricing_analysis.fuel_surcharge_usd
                          )}
                        </strong>
                      </div>

                      <div className="pricing-item">
                        <span>Port Charges</span>
                        <strong>
                          {formatMoney(
                            result.pricing_analysis.port_charge_usd
                          )}
                        </strong>
                      </div>

                      <div className="pricing-item">
                        <span>Risk Surcharge</span>
                        <strong>
                          {formatMoney(
                            result.pricing_analysis.risk_surcharge_usd
                          )}
                        </strong>
                      </div>

                      <div className="pricing-item">
                        <span>Demand Factor</span>
                        <strong>
                          {result.pricing_analysis.demand_factor}
                        </strong>
                      </div>

                      <div className="pricing-item">
                        <span>Operating Cost</span>
                        <strong>
                          {formatMoney(
                            result.pricing_analysis.operating_cost_usd
                          )}
                        </strong>
                      </div>

                      <div className="pricing-item">
                        <span>Demand Adjusted Cost</span>
                        <strong>
                          {formatMoney(
                            result.pricing_analysis.demand_adjusted_cost_usd
                          )}
                        </strong>
                      </div>

                      <div className="pricing-item">
                        <span>Target Margin</span>
                        <strong>
                          {result.pricing_analysis.target_margin_percent}%
                        </strong>
                      </div>

                    </div>
                  </div>

                  {/* Margin Agent */}
                  <div className="agent-result-section">
                    <h3>Margin Agent</h3>

                    <div className="margin-result-grid">

                      <div className="margin-result-item">
                        <span>Cost Per Container</span>
                        <strong>
                          {formatMoney(
                            result.margin_analysis.cost_per_container
                          )}
                        </strong>
                      </div>

                      <div className="margin-result-item">
                        <span>Target Margin</span>
                        <strong>
                          {result.margin_analysis.target_margin_percent}%
                        </strong>
                      </div>

                      <div className="margin-result-item">
                        <span>Selling Price Per Container</span>
                        <strong>
                          {formatMoney(
                            result.margin_analysis.selling_price_per_container
                          )}
                        </strong>
                      </div>

                      <div className="margin-result-item">
                        <span>Profit Per Container</span>
                        <strong>
                          {formatMoney(
                            result.margin_analysis.profit_per_container
                          )}
                        </strong>
                      </div>

                    </div>

                    {/* Admin shipment financial summary */}
                    <div className="shipment-price-summary">
                      <div>
                        <span>Number of Containers</span>
                        <strong>{containers}</strong>
                      </div>

                      <div>
                        <span>Estimated Selling Price for Shipment</span>
                        <strong>
                          {formatMoney(
                            Number(
                              result.margin_analysis.selling_price_per_container || 0
                            ) * Number(containers)
                          )}
                        </strong>
                      </div>

                      <div>
                        <span>Estimated Total Profit</span>
                        <strong>
                          {formatMoney(
                            Number(
                              result.margin_analysis.profit_per_container || 0
                            ) * Number(containers)
                          )}
                        </strong>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* CUSTOMER VIEW */}
                  <h3 className="section-heading">
                    Estimated Shipment Price
                  </h3>

                  <p className="subtitle">
                    Your estimated shipping price based on the recommended
                    route.
                  </p>

                  <div className="margin-result-grid">

                    <div className="margin-result-item">
                      <span>Price Per Container</span>
                      <strong>
                        {formatMoney(
                          result.margin_analysis.selling_price_per_container
                        )}
                      </strong>
                    </div>

                    <div className="margin-result-item">
                      <span>Number of Containers</span>
                      <strong>{containers}</strong>
                    </div>

                    <div className="margin-result-item">
                      <span>Total Estimated Shipment Price</span>
                      <strong>
                        {formatMoney(
                          Number(
                            result.margin_analysis.selling_price_per_container || 0
                          ) * Number(containers)
                        )}
                      </strong>
                    </div>

                  </div>

                  <div className="approval-notice">
  <h4>Quotation Approval in Progress</h4>

  <p>
    This is an estimated shipping price based on your selected
    route and shipment details. Our team will carefully review
    your quotation request. Kindly wait while our admin team
    verifies and approves your request. The confirmed quotation
    will be shared with you once the approval process is complete.
  </p>
</div>
                </>
              )}

            </section>
          )}

          {/* Admin route comparison */}
          {isAdmin ? (
            <>
              <h3 className="section-heading">
                Available Route Comparison
              </h3>

              {result.available_routes?.length ? (
                <div className="table-wrapper">
                  <table className="route-table">
                    <thead>
                      <tr>
                        <th>Route ID</th>
                        <th>Type</th>
                        <th>Score</th>
                        <th>Transit</th>
                        <th>Distance</th>
                        <th>Transfers</th>
                        <th>Freight (USD)</th>
                      </tr>
                    </thead>

                    <tbody>
                      {result.available_routes.map((route) => (
                        <tr
                          key={route.route_id}
                          className={
                            route.route_id === result.recommended_route
                              ? "best-route-row"
                              : ""
                          }
                        >
                          <td>
                            <strong>{route.route_id}</strong>

                            {route.route_id === result.recommended_route && (
                              <span className="best-tag">Best</span>
                            )}
                          </td>

                          <td>{route.route_type}</td>
                          <td><strong>{route.route_score}</strong></td>
                          <td>{route.transit_days} days</td>
                          <td>{route.distance_nm} nm</td>
                          <td>{route.transshipments}</td>
                          <td>{formatMoney(route.base_freight_usd)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p>No route comparison data received.</p>
              )}

              <h3 className="section-heading">
                Individual Route Score Breakdown
              </h3>

              {(result.available_routes || []).map((route) => (
                <div className="route-breakdown" key={route.route_id}>
                  <h4>
                    {route.route_id} - Overall Score: {route.route_score}
                  </h4>

                  <div className="breakdown-grid">
                    <p>
                      Transit: <strong>{route.transit_score}</strong>
                    </p>

                    <p>
                      Distance: <strong>{route.distance_score}</strong>
                    </p>

                    <p>
                      Transshipment:{" "}
                      <strong>{route.transshipment_score}</strong>
                    </p>
                  </div>
                </div>
              ))}

              <p className="broker-note">
                Note: Route scores are calculated using the current weighted
                scoring model. Freight values are dataset base prices.
              </p>
            </>
          ) : (
            <>
              <h3 className="section-heading">Alternative Routes</h3>

              {result.alternative_routes?.length ? (
                result.alternative_routes.map((route) => (
                  <div className="route-breakdown" key={route.route_id}>
                    <h4>
                      {route.route_id} · Score {route.route_score}
                    </h4>

                    <p>
                      Transit: {route.transit_days} days · Distance:{" "}
                      {route.distance_nm} nm · Transfers:{" "}
                      {route.transshipments}
                    </p>
                  </div>
                ))
              ) : (
                <p>No alternative routes available.</p>
              )}
            </>
          )}

          {/* Customer quotation creation */}
          {!isAdmin && (
            <div className="quotation-create-panel">
              <h3>Continue with this Route</h3>

              <p>
                Submit this route as a quotation request. An admin
                can review it and send you a final quotation.
              </p>

              <div className="field">
                <label>Additional Request Note (Optional)</label>

                <textarea
                  rows="3"
                  value={requestNote}
                  onChange={(e) => setRequestNote(e.target.value)}
                  placeholder="Add any details for the admin..."
                />
              </div>

              <button
                type="button"
                onClick={createQuotation}
                disabled={creatingQuotation}
              >
                {creatingQuotation
                  ? "Submitting..."
                  : "Create Quotation"}
              </button>
            </div>
          )}
        </>
      ) : (
        <p>{result.Message || result.message || "No route found."}</p>
      )}
    </section>
  );

  // Quotation cards
  const quotationCards = quotations.map((q) => (
    <article className="quotation-card" key={q.quotation_id}>
      <div className="quotation-card-heading">
        <div>
          <p className="quotation-id">{q.quotation_id}</p>

          <h3>
            {q.origin} <span>→</span> {q.destination}
          </h3>
        </div>

        <span className={statusClass(q.status)}>{q.status}</span>
      </div>

      <div className="quotation-details-grid">
        <div>
          <span>Customer</span>
          <strong>{q.customer_name}</strong>
        </div>

        <div>
          <span>Cargo</span>
          <strong>{q.cargo_type}</strong>
        </div>

        <div>
          <span>Containers</span>
          <strong>{q.containers}</strong>
        </div>

        <div>
          <span>Route ID</span>
          <strong>{q.route_id}</strong>
        </div>

        <div>
          <span>Transit</span>
          <strong>{q.transit_days} days</strong>
        </div>

        <div>
          <span>Base Freight</span>
          <strong>{formatMoney(q.base_freight_usd)}</strong>
        </div>

        {q.final_freight_usd !== undefined && (
          <div>
            <span>Final Freight</span>
            <strong>{formatMoney(q.final_freight_usd)}</strong>
          </div>
        )}

        {q.additional_charges !== undefined && (
          <div>
            <span>Additional Charges</span>
            <strong>{formatMoney(q.additional_charges)}</strong>
          </div>
        )}

        {q.total_amount_usd !== undefined && (
          <div>
            <span>Total Amount</span>
            <strong>{formatMoney(q.total_amount_usd)}</strong>
          </div>
        )}
      </div>

{/* ADMIN: PRICING AND MARGIN AGENT RESULTS */}
{isAdmin && q.pricing_analysis && q.margin_analysis && (
  <div className="quotation-agent-analysis">

    <h3>AI Pricing & Margin Analysis</h3>

    {/* PRICING AGENT */}
    <div className="quotation-agent-section">

      <h4>Pricing Agent</h4>

      <div className="quotation-details-grid">

        <div>
          <span>Base Freight</span>
          <strong>
            {formatMoney(q.base_freight_usd)}
          </strong>
        </div>

        <div>
          <span>Fuel Surcharge</span>
          <strong>
            {formatMoney(q.pricing_analysis.fuel_surcharge_usd)}
          </strong>
        </div>

        <div>
          <span>Port Charges</span>
          <strong>
            {formatMoney(q.pricing_analysis.port_charge_usd)}
          </strong>
        </div>

        <div>
          <span>Risk Surcharge</span>
          <strong>
            {formatMoney(q.pricing_analysis.risk_surcharge_usd)}
          </strong>
        </div>

        <div>
          <span>Demand Factor</span>
          <strong>
            {q.pricing_analysis.demand_factor ?? "N/A"}
          </strong>
        </div>

        <div>
          <span>Operating Cost</span>
          <strong>
            {formatMoney(q.pricing_analysis.operating_cost_usd)}
          </strong>
        </div>

        <div>
          <span>Demand Adjusted Cost</span>
          <strong>
            {formatMoney(q.pricing_analysis.demand_adjusted_cost_usd)}
          </strong>
        </div>

        <div>
          <span>Target Margin</span>
          <strong>
            {q.pricing_analysis.target_margin_percent ?? "N/A"}%
          </strong>
        </div>

      </div>
    </div>

    {/* MARGIN AGENT */}
    <div className="quotation-agent-section">

      <h4>Margin Agent</h4>

      <div className="quotation-details-grid">

        <div>
          <span>Cost Per Container</span>
          <strong>
            {formatMoney(q.margin_analysis.cost_per_container)}
          </strong>
        </div>

        <div>
          <span>Target Margin</span>
          <strong>
            {q.margin_analysis.target_margin_percent ?? "N/A"}%
          </strong>
        </div>

        <div>
          <span>Selling Price Per Container</span>
          <strong>
            {formatMoney(q.margin_analysis.selling_price_per_container)}
          </strong>
        </div>

        <div>
          <span>Profit Per Container</span>
          <strong>
            {formatMoney(q.margin_analysis.profit_per_container)}
          </strong>
        </div>

        <div>
          <span>Estimated Shipment Selling Price</span>
          <strong>
            {formatMoney(
              Number(q.margin_analysis.selling_price_per_container || 0) *
              Number(q.containers || 0)
            )}
          </strong>
        </div>

        <div>
          <span>Estimated Total Profit</span>
          <strong>
            {formatMoney(
              Number(q.margin_analysis.profit_per_container || 0) *
              Number(q.containers || 0)
            )}
          </strong>
        </div>

      </div>
    </div>

  </div>
)}


      {q.request_note && (
        <p className="quotation-note">
          <strong>Customer note:</strong> {q.request_note}
        </p>
      )}

      {q.broker_note && (
        <p className="quotation-note">
          <strong>Admin note:</strong> {q.broker_note}
        </p>
      )}

      {isAdmin ? (
        <div className="quotation-actions">
          {q.status === "Pending" && (
            <button
              type="button"
              onClick={() => reviewQuotation(q.quotation_id)}
            >
              Review Request
            </button>
          )}

          {(q.status === "Pending" || q.status === "Under Review") && (
            <button
              type="button"
              className="secondary-action"
              onClick={() => openSendForm(q)}
            >
              Send Final Quotation
            </button>
          )}

          {q.status === "Accepted" && (
            <button
              type="button"
              onClick={() => updateShipment(q, "In Progress")}
            >
              Mark Shipment In Progress
            </button>
          )}

          {q.status === "In Progress" && (
            <button
              type="button"
              onClick={() => updateShipment(q, "Completed")}
            >
              Mark Shipment Completed
            </button>
          )}
        </div>
      ) : (
        <div className="quotation-actions">
          {q.status === "Quotation Sent" && (
            <>
              <button
                type="button"
                onClick={() => customerResponse(q, "accept")}
              >
                Accept Quotation
              </button>

              <button
                type="button"
                className="danger-action"
                onClick={() => customerResponse(q, "reject")}
              >
                Reject Quotation
              </button>
            </>
          )}

          {q.status === "Accepted" && (
            <p className="inline-status-message">
              Your quotation is accepted. Shipment is awaiting processing.
            </p>
          )}

          {q.status === "In Progress" && (
            <p className="inline-status-message">
              Your shipment is currently in progress.
            </p>
          )}

          {q.status === "Completed" && (
            <p className="inline-status-message">
              Your shipment has been completed.
            </p>
          )}
        </div>
      )}
    </article>
  ));

  // Admin dashboard counts
  const pendingCount = quotations.filter((q) =>
    ["Pending", "Under Review"].includes(q.status)
  ).length;

  const sentCount = quotations.filter(
    (q) => q.status === "Quotation Sent"
  ).length;

  const completedCount = quotations.filter(
    (q) => q.status === "Completed"
  ).length;
  // Company revenue from completed shipments
const totalRevenue = quotations
  .filter((q) => q.status === "Completed")
  .reduce((total, q) => total + Number(q.total_amount_usd || 0), 0);

// Estimated profit from approved/sent and accepted shipments
const estimatedProfit = quotations
  .filter((q) =>
    ["Quotation Sent", "Accepted", "In Progress", "Completed"].includes(q.status)
  )
  .reduce((total, q) => {
    const profitPerContainer = Number(
      q.margin_analysis?.profit_per_container || 0
    );

    const containerCount = Number(q.containers || 0);

    return total + profitPerContainer * containerCount;
  }, 0);

// Rejected quotations
const rejectedCount = quotations.filter(
  (q) => q.status === "Rejected"
).length;

  const activeCount = quotations.filter((q) =>
    ["Accepted", "In Progress"].includes(q.status)
  ).length;
// Quotation status chart data
const statusData = [
  { name: "Pending Approval", value: pendingCount },
  { name: "Approved & Sent", value: sentCount },
  { name: "Active Shipments", value: activeCount },
  { name: "Completed Shipments", value: completedCount },
  { name: "Rejected", value: rejectedCount }
];
const chartColors = [
  "#8065B0",
  "#65A6D9",
  "#E5A45B",
  "#65A987",
  "#D97777"
];

// Most requested shipping routes
const routeCounts = {};

quotations.forEach((q) => {
  const route = `${q.origin} → ${q.destination}`;
  routeCounts[route] = (routeCounts[route] || 0) + 1;
});

const routeData = Object.entries(routeCounts)
  .map(([route, count]) => ({
    route,
    count
  }))
  .sort((a, b) => b.count - a.count)
  .slice(0, 5);
  return (
    <div className="app">
      <header className="header">
        <h1>Maritime Freight Intelligence</h1>

        <p>
          {isAdmin
            ? "Admin Workspace"
            : "Agentic AI for Freight Pricing and Route Optimization"}
        </p>

        <div className="user-info">
          <span>
            Welcome, {currentUser.name} (
            {isAdmin ? "Admin" : "Customer"})
          </span>

          <button className="logout-button" onClick={logout}>
            Logout
          </button>
        </div>
      </header>

      {/* Navigation */}
      <nav className="workspace-nav">
        {isAdmin ? (
          <>
            <button
              className={activeView === "dashboard" ? "nav-active" : ""}
              onClick={() => setActiveView("dashboard")}
            >
              Dashboard
            </button>

            <button
              className={activeView === "routes" ? "nav-active" : ""}
              onClick={() => setActiveView("routes")}
            >
              Route Analysis
            </button>

            <button
              className={activeView === "quotations" ? "nav-active" : ""}
              onClick={() => setActiveView("quotations")}
            >
              Quotations
            </button>

            <button
              className={activeView === "analytics" ? "nav-active" : ""}
              onClick={() => setActiveView("analytics")}
            >
              Analytics
            </button>
          </>
        ) : (
          <>
            <button
              className={activeView === "routes" ? "nav-active" : ""}
              onClick={() => setActiveView("routes")}
            >
              Analyse Route
            </button>

            <button
              className={activeView === "quotations" ? "nav-active" : ""}
              onClick={() => setActiveView("quotations")}
            >
              My Quotations
            </button>
          </>
        )}
      </nav>

      <main className={`container ${isAdmin ? "broker-container" : ""}`}>
        {error && <p className="error">{error}</p>}

        {quotationError && (
          <p className="error">{quotationError}</p>
        )}

        {quotationMessage && (
          <p className="success-message">{quotationMessage}</p>
        )}

        {/* Route analysis page */}
        {activeView === "routes" && (
          <>
            {routeForm}
            {routeResults}
          </>
        )}

        {/* Admin dashboard */}
      
{/* Admin Dashboard */}
{activeView === "dashboard" && isAdmin && (
  <>
    <section className="broker-welcome">
      <h2>Company Performance Dashboard</h2>

      <p>
        Monitor maritime business performance, quotation approvals,
        revenue generation and shipment operations.
      </p>
    </section>

    <div className="broker-stat-grid company-stat-grid">

      <div className="broker-stat-card">
        <span>Total Quotations</span>
        <strong>{quotations.length}</strong>
      </div>

      <div className="broker-stat-card">
        <span>Pending Approval</span>
        <strong>{pendingCount}</strong>
      </div>

      <div className="broker-stat-card">
        <span>Approved &amp; Sent Quotations</span>
        <strong>{sentCount}</strong>
      </div>

      <div className="broker-stat-card">
        <span>Active Shipments</span>
        <strong>{activeCount}</strong>
      </div>

      <div className="broker-stat-card">
        <span>Completed Shipments</span>
        <strong>{completedCount}</strong>
      </div>

      <div className="broker-stat-card">
        <span>Total Revenue</span>
        <strong>{formatMoney(totalRevenue)}</strong>
      </div>

      <div className="broker-stat-card profit-stat">
        <span>Estimated Company Profit</span>
        <strong>{formatMoney(estimatedProfit)}</strong>
      </div>

    </div>
  </>
)}

        {/* Quotations page */}
        {activeView === "quotations" && (
          <section className="result-card quotation-list-section">
            <div className="section-title-row">
              <div>
                <h2>
                  {isAdmin ? "Customer Quotations" : "My Quotations"}
                </h2>

                <p className="subtitle">
                  {isAdmin
                    ? "Review requests and manage quotation and shipment status."
                    : "View quotation responses and track your shipment progress."}
                </p>
              </div>

              <button
                type="button"
                className="refresh-button"
                onClick={loadQuotations}
              >
                Refresh
              </button>
            </div>

            {quotationLoading ? (
              <p>Loading quotations...</p>
            ) : quotations.length ? (
              quotationCards
            ) : (
              <p className="empty-state">No quotations found yet.</p>
            )}
          </section>
        )}

        {/* Admin analytics page */}
        {activeView === "analytics" && isAdmin && (
          <section className="result-card">
            <h2>Quotation Analytics</h2>

            <p className="subtitle">
              Overview of quotation requests and shipment completion.
            </p>

            <div className="broker-stat-grid analytics-grid">

  <div className="broker-stat-card">
    <span>Total Quotations</span>
    <strong>{quotations.length}</strong>
  </div>

  <div className="broker-stat-card">
    <span>Pending Approval</span>
    <strong>{pendingCount}</strong>
  </div>

  <div className="broker-stat-card">
    <span>Quotations Approved </span>
    <strong>{sentCount}</strong>
  </div>

  <div className="broker-stat-card">
    <span>Active Shipments</span>
    <strong>{activeCount}</strong>
  </div>

  <div className="broker-stat-card">
    <span>Completed Shipments</span>
    <strong>{completedCount}</strong>
  </div>

  <div className="broker-stat-card">
    <span>Total Revenue</span>
    <strong>{formatMoney(totalRevenue)}</strong>
  </div>

  <div className="broker-stat-card profit-stat">
    <span>Estimated Company Profit</span>
    <strong>{formatMoney(estimatedProfit)}</strong>
  </div>

</div>
            {/* ANALYTICS GRAPHS */}
<div className="analytics-chart-grid">

  {/* Quotation Status Doughnut Chart */}
  <div className="analytics-chart-card">
    <h3>Quotation Status Distribution</h3>

    {quotations.length > 0 ? (
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={statusData.filter((item) => item.value > 0)}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={65}
            outerRadius={100}
            paddingAngle={3}
          >
            {statusData
              .filter((item) => item.value > 0)
              .map((entry) => (
                <Cell
                  key={entry.name}
                  fill={chartColors[statusData.indexOf(entry)]}
                />
              ))}
          </Pie>

          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    ) : (
      <p>No quotation data available.</p>
    )}
  </div>

  {/* Popular Shipping Routes Bar Chart */}
  <div className="analytics-chart-card">
    <h3>Most Requested Shipping Routes</h3>

    {routeData.length > 0 ? (
      <ResponsiveContainer width="100%" height={300}>
        <BarChart
          data={routeData}
          margin={{ top: 15, right: 15, left: 0, bottom: 35 }}
        >
          <CartesianGrid strokeDasharray="3 3" />

          <XAxis
            dataKey="route"
            angle={-20}
            textAnchor="end"
            interval={0}
            height={65}
          />

          <YAxis allowDecimals={false} />

          <Tooltip />

          <Bar
            dataKey="count"
            name="Quotation Requests"
            fill="#8065B0"
            radius={[6, 6, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    ) : (
      <p>No shipping route data available.</p>
    )}
  </div>

</div>

            <h3 className="section-heading">
              Quotation Status Summary
            </h3>

            {[
              ["Pending / Under Review", pendingCount],
              ["Quotation Sent", sentCount],
              ["Active Shipments", activeCount],
              ["Completed", completedCount],
              [
                "Rejected",
                quotations.filter((q) => q.status === "Rejected").length,
              ],
            ].map(([label, count]) => (
              <div className="analytics-row" key={label}>
                <span>{label}</span>
                <strong>{count}</strong>
              </div>
            ))}
          </section>
        )}
      </main>

      {/* Send final quotation modal */}
      {selectedQuotation && (
        <div className="modal-backdrop" role="presentation">
          <section
            className="quotation-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="send-quotation-title"
          >
            <button
              className="modal-close"
              type="button"
              onClick={() => setSelectedQuotation(null)}
              aria-label="Close"
            >
              ×
            </button>

            <h2 id="send-quotation-title">
              Send Final Quotation
            </h2>

            <p className="subtitle">
              Request {selectedQuotation.quotation_id} ·{" "}
              {selectedQuotation.customer_name}
            </p>

            <form onSubmit={sendFinalQuotation}>
              <div className="field">
                <label>Final Freight (USD)</label>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={finalFreight}
                  onChange={(e) => setFinalFreight(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label>Additional Charges (USD)</label>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={additionalCharges}
                  onChange={(e) => setAdditionalCharges(e.target.value)}
                />
              </div>

              <div className="field">
                <label>Admin Note (Optional)</label>

                <textarea
                  rows="3"
                  value={brokerNote}
                  onChange={(e) => setBrokerNote(e.target.value)}
                  placeholder="Add a note for the customer..."
                />
              </div>

              <div className="modal-total">
                <span>Total Amount</span>

                <strong>
                  {formatMoney(
                    Number(finalFreight || 0) +
                      Number(additionalCharges || 0)
                  )}
                </strong>
              </div>

              <button type="submit" disabled={sendingQuotation}>
                {sendingQuotation
                  ? "Sending..."
                  : "Send Quotation to Customer"}
              </button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

export default App;
