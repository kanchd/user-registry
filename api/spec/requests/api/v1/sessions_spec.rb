require "rails_helper"

RSpec.describe "POST /api/v1/session", type: :request do
  let!(:account) { Account.create!(email: "ada@example.com", password: "correct-horse", role: :admin) }

  def log_in(email: "ada@example.com", password: "correct-horse")
    post "/api/v1/session", params: { email:, password: }, as: :json
  end

  it "issues a token for valid credentials" do
    log_in

    expect(response).to have_http_status(:created)
    expect(response.headers["Cache-Control"]).to eq("no-store")
    expect(response.parsed_body).to include(
      "token_type" => "Bearer",
      "expires_in" => 3600,
      "account" => { "email" => "ada@example.com", "role" => "admin" }
    )
    expect(AccessToken.account_id(response.parsed_body["access_token"])).to eq(account.id.to_s)
  end

  it "ignores case and surrounding whitespace in the email" do
    log_in(email: " ADA@example.com ")

    expect(response).to have_http_status(:created)
  end

  it "gives the same response for a wrong password and an unknown email" do
    log_in(password: "wrong-password")
    wrong_password = [ response.status, response.body ]

    log_in(email: "nobody@example.com")
    unknown_email = [ response.status, response.body ]

    expect(wrong_password).to eq(unknown_email)
    expect(response).to have_http_status(:unauthorized)
    expect(response.parsed_body.dig("error", "code")).to eq("invalid_credentials")
  end

  it "returns 400 when a credential is missing or not a string" do
    log_in(password: nil)
    expect(response).to have_http_status(:bad_request)
    expect(response.parsed_body.dig("error", "message")).to eq("password is required")

    log_in(email: { "$ne" => "" })
    expect(response).to have_http_status(:bad_request)
  end

  it "returns 400 for malformed JSON" do
    post "/api/v1/session", params: '{"email": ', headers: { "Content-Type" => "application/json" }

    expect(response).to have_http_status(:bad_request)
    expect(response.parsed_body.dig("error", "code")).to eq("malformed_json")
  end

  [ 12345, "null\0byte" ].each do |password|
    it "treats #{password.inspect} as a wrong password" do
      log_in(password:)

      expect(response).to have_http_status(:unauthorized)
    end
  end

  it "limits repeated attempts until the window passes" do
    10.times { log_in(password: "wrong-password") }
    expect(response).to have_http_status(:unauthorized)

    log_in
    expect(response).to have_http_status(:too_many_requests)
    expect(response.headers["Retry-After"]).to eq("180")

    travel 3.minutes + 1.second do
      log_in
      expect(response).to have_http_status(:created)
    end
  end
end
