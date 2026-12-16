require "rails_helper"

RSpec.describe "API authentication", type: :request do
  let(:account) { Account.create!(email: "ada@example.com", password: "correct-horse") }

  def expect_unauthorized
    expect(response).to have_http_status(:unauthorized)
    expect(response.headers["WWW-Authenticate"]).to eq("Bearer")
    expect(response.parsed_body.dig("error", "code")).to eq("invalid_token")
  end

  public_endpoints = [ "POST /api/v1/session" ]

  endpoints = Rails.application.routes.routes.filter_map do |route|
    path = route.path.spec.to_s.delete_suffix("(.:format)")
    "#{route.verb} #{path}" if path.start_with?("/api/")
  end

  (endpoints - public_endpoints).each do |endpoint|
    it "protects #{endpoint}" do
      verb, path = endpoint.split

      process(verb.downcase.to_sym, path.gsub(/:\w+/, "1"))

      expect_unauthorized
    end
  end

  it "accepts a valid token" do
    get "/api/v1/users", headers: auth_headers(account)

    expect(response).to have_http_status(:ok)
  end

  it "rejects a token that is malformed or uses another scheme" do
    token = AccessToken.issue(account)

    [ "Bearer", "Bearer nonsense", "Basic #{token}", token ].each do |authorization|
      get "/api/v1/users", headers: { "Authorization" => authorization }

      expect_unauthorized
    end
  end

  it "rejects a token passed in the query string" do
    get "/api/v1/users", params: { access_token: AccessToken.issue(account) }

    expect_unauthorized
  end

  it "rejects an expired token" do
    headers = auth_headers(account)

    travel AccessToken::LIFETIME + 1.second do
      get "/api/v1/users", headers:
    end

    expect_unauthorized
  end

  it "rejects a token as soon as its account is deleted" do
    headers = auth_headers(account)
    account.destroy!

    get "/api/v1/users", headers: headers

    expect_unauthorized
  end
end
