export default function Cart({
  items,
  onClose,
  decreaseQuantity,
  increaseQuantity,
  onOpenCheckout,
}) {
  const total = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  return (
    <>
      <dialog className="modal" open>
        <div className="cart">
          <h2>Your Cart</h2>

          <ul>
            {items.length === 0 && <p>No items yet...</p>}

            {items.map((item) => (
              <li key={item.id} className="cart-item">
                <p>
                  {item.name}-{item.quantity} x {item.price}€
                </p>
                <div className="cart-item-actions">
                  <button onClick={() => decreaseQuantity(item.id)}>-</button>
                  <span>{item.quantity}</span>
                  <button onClick={() => increaseQuantity(item.id)}>+</button>
                </div>
              </li>
            ))}
          </ul>

          <div className="cart-total">
            <span>Total: {total.toFixed(2)} €</span>
          </div>

          <div className="modal-actions">
            <button className="text-button" onClick={onClose}>
              Close
            </button>
            <button
              className="button"
              onClick={() => {
                onClose();
                onOpenCheckout();
              }}
            >
              Checkout
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
