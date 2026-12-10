import { Form } from "react-router";

export default function Login() {
  return (
    <>
      <h1>SIQO Payment Gateway</h1>
      <Form method="get" action="/auth">
        <label>
          Shop domain
          <input type="text" name="shop" placeholder="example.myshopify.com" required />
        </label>
        <button type="submit">Log in</button>
      </Form>
    </>
  );
}
