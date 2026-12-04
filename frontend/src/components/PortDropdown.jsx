
import { useEffect, useState } from "react";
import axios from "axios";

function PortDropdown({ label, value, onChange }) {
    const [ports, setPorts] = useState([]);
    const [suggestions, setSuggestions] = useState([]);
    const [showSuggestions, setShowSuggestions] = useState(false);

    useEffect(() => {
        axios.get("http://127.0.0.1:8000/api/ports")
            .then((response) => {
                setPorts(response.data.ports);
            })
            .catch((error) => {
                console.error("Error fetching ports:", error);
            });
    }, []);

    const handleChange = (e) => {
        const input = e.target.value;

        onChange(input);

        if (input.trim() === "") {
            setSuggestions([]);
            setShowSuggestions(false);
            return;
        }

        const filtered = ports.filter((port) =>
            port.toLowerCase().startsWith(input.toLowerCase())
        );

        setSuggestions(filtered);
        setShowSuggestions(true);
    };

    const selectPort = (port) => {
        onChange(port);
        setShowSuggestions(false);
    };

    return (
        <div className="port-dropdown">
            <label>{label}</label>

            <input
                type="text"
                value={value}
                placeholder="Enter port name..."
                onChange={handleChange}
                onFocus={() => {
                    if (value.trim()) {
                        setShowSuggestions(true);
                    }
                }}
            />

            {showSuggestions && suggestions.length > 0 && (
                <ul className="suggestion-list">
                    {suggestions.map((port) => (
                        <li
                            key={port}
                            onClick={() => selectPort(port)}
                        >
                            {port}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

export default PortDropdown;
