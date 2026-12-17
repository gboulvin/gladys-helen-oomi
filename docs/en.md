# Helen / Oomi

Finnish spot electricity prices for Helen / Oomi spot contracts: the price of the current hour (or quarter of an hour), the day's statistics, and scenes that react to cheap or expensive electricity.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Helen / Oomi** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

The prices come from the public Finnish market data (Nord Pool day-ahead, through porssisahko.net, VAT included). No account and no API key are needed, but the integration needs Internet access (cloud) and only makes sense in Finland.

- **Contract margin (c/kWh)**: the margin of your contract, added to the market price (VAT included).
- **Cheap price up to** / **Expensive price from** (c/kWh): the thresholds of the three levels _cheap_, _normal_ and _expensive_.
- **Refresh interval (s)**: how often the prices are read (one minute minimum).

The **Test the price service** button checks the connection.

## Usage

In the Discovery tab, add the **Helen / Oomi spot price** device. It carries the price now, the average, lowest and highest price of the day (c/kWh, margin included) and a "cheap price now" flag.

## Scenes and dashboards

- **Trigger "Price level changed"**: fires when the price moves to another level. Filter on the new level; the variables are `level`, `previous_level` and `price`.
- **Action "Refresh the spot prices"**: reads the prices now. Outputs: `price`, `level`, `next_price` (-1 when unknown).
- **Action "Find the cheapest period"**: finds the cheapest stretch of N hours among the known prices (tomorrow's prices are published in the afternoon). Outputs: `found`, `is_now`, `start`, `end`, `average_price`. Handy to start a dishwasher or a water heater at the best time.
- **Widget "Spot prices"**: price curve with the current time, current and average price, level, next slot and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-helen-oomi/issues).
