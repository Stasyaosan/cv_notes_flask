let reg = document.getElementById("reg");
reg.addEventListener("click", function (event) {
  event.preventDefault();
  let login = document.getElementById("login");
  let password = document.getElementById("password");

  regAuthPost(login.value, password.value, "/regPost");
});

let auth = document.getElementById("auth");
auth.addEventListener("click", function (event) {
  event.preventDefault();
  let login = document.getElementById("login");
  let password = document.getElementById("password");

  regAuthPost(login.value, password.value, "/authPost");
});

async function regAuthPost(login, password, path) {
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        login: login,
        password: password,
      }),
    });

    const data = await response.json();

    let message_box = document.getElementById("message_box");
    message_box.textContent = data.message;
    message_box.classList.remove("d-none");
    if (response.ok) {
      if (data.ok) {
        message_box.classList.remove("alert-danger");
        message_box.classList.add("alert-success");

        setTimeout(() => {
          window.location.href = '/'
        }, 1500)

      } else {
        message_box.classList.remove("alert-success");
        message_box.classList.add("alert-danger");
      }
    }
  } catch (e) {}
}