return unless Rails.env.development? || ENV["SEED_DEMO_DATA"] == "true"

[
  { first_name: "Ada", last_name: "Lovelace", date_of_birth: "1815-12-10" },
  { first_name: "Grace", last_name: "Hopper", date_of_birth: "1906-12-09" },
  { first_name: "Alan", last_name: "Turing", date_of_birth: "1912-06-23" }
].each { |attributes| User.find_or_create_by!(attributes) }

%w[admin viewer].each do |role|
  Account.find_or_create_by!(email: "#{role}@example.com") do |account|
    account.role = role
    account.password = "demo-password"
  end
end
