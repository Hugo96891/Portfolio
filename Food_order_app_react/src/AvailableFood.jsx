import { useState, useEffect } from "react";

export default function AvailableFood({ onAddToCart }) {
  const [isFetching, setIsFetching] = useState(false);
  const [availableFood, setAvailableFood] = useState([]);
  useEffect(() => {
    async function loadFood() {
      try {
        setIsFetching(true);
        const response = await fetch("http://localhost:3000/meals");
        const data = await response.json();
        setAvailableFood(data);
        setIsFetching(false);
      } catch (err) {
        console.error(err);
      }
    }

    loadFood();
  }, []);

  if (isFetching) {
    return <p className="center">Loading...</p>;
  }
  return (
    <div id="meals">
      <ul id="meals">
        {availableFood.map((meal) => (
          <li key={meal.id} className="meal-item">
            <article>
              <img
                src={`http://localhost:3000/${meal.image}`}
                alt={meal.name}
              />

              <h3>{meal.name}</h3>
              <p className="meal-item-price">{meal.price} €</p>

              <p className="meal-item-description">{meal.description}</p>

              <div className="meal-item-actions">
                <button className="button" onClick={() => onAddToCart(meal)}>
                  Add to Cart
                </button>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </div>
  );
}
