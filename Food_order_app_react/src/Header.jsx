import logo from "./assets/logo.jpg";
import Cart from "./Cart";

export default function Header({
  cartItems,
  decreaseQuantity,
  increaseQuantity,
  showCart,
  onCloseCart,
  onOpenCart,
  onCloseCheckout,
  onOpenCheckout,
  showCheckout,
}) {
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <>
      <header id="main-header">
        <div id="title">
          <img src={logo} alt="Imagem header" />
          <h1>ReactFood</h1>
        </div>
        <nav>
          <button className="text-button" onClick={onOpenCart}>
            Cart ({cartCount})
          </button>
        </nav>
      </header>
      {showCart && (
        <div className="modal-backdrop">
          <Cart
            decreaseQuantity={decreaseQuantity}
            increaseQuantity={increaseQuantity}
            items={cartItems}
            onClose={onCloseCart}
            onOpenCheckout={onOpenCheckout}
            onCloseCheckout={onCloseCheckout}
            showCheckout={showCheckout}
          />
        </div>
      )}
    </>
  );
}
