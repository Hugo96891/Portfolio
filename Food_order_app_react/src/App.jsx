import { useState } from "react";
import AvailableFood from "./AvailableFood";
import Header from "./Header";
import Checkout from "./Checkout";

function App() {
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);

  function openCart() {
    setShowCheckout(false);
    setShowCart(true);
  }

  function closeCart() {
    setShowCart(false);
  }

  function openCheckout() {
    setShowCart(false);
    setShowCheckout(true);
  }

  function closeCheckout() {
    setShowCheckout(false);
  }

  function limparCart() {
    setCart([]);
  }

  function addToCart(meal) {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === meal.id);

      if (existing) {
        // aumenta quantidades
        return prev.map((item) =>
          item.id === meal.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }

      // adiciona novo item com quantidade 1
      return [...prev, { ...meal, quantity: 1 }];
    });
  }

  function increaseQuantity(itemId) {
    setCart((prev) =>
      prev.map((i) =>
        i.id === itemId ? { ...i, quantity: i.quantity + 1 } : i
      )
    );
  }

  function decreaseQuantity(itemId) {
    setCart(
      (prev) =>
        prev
          .map((i) =>
            i.id === itemId ? { ...i, quantity: i.quantity - 1 } : i
          )
          .filter((i) => i.quantity > 0) // remove item se quantidade for 0
    );
  }

  return (
    <>
      <Header
        decreaseQuantity={decreaseQuantity}
        increaseQuantity={increaseQuantity}
        cartItems={cart}
        showCart={showCart}
        onCloseCart={closeCart}
        onOpenCart={openCart}
        onOpenCheckout={openCheckout}
        onCloseCheckout={closeCheckout}
        showCheckout={showCheckout}
      />
      <AvailableFood onAddToCart={addToCart} />
      {showCheckout && (
        <div className="modal-backdrop">
          <Checkout
            price={cart
              .reduce((s, i) => s + i.price * i.quantity, 0)
              .toFixed(2)}
            onClose={closeCheckout}
            items={cart}
            limpar={limparCart}
          />
        </div>
      )}
    </>
  );
}

export default App;
